"""
The one payment envelope used by every path in QuantumShield.

    classical     toy RSA wraps a secret            -> Shor's can recover it
    hybrid        toy RSA secret + ML-KEM-768 secret -> Shor's recovers only half
    quantum_safe  ML-KEM-768 secret                  -> nothing to factor

The payload is always AES-256-GCM under HKDF-SHA256(secret(s)).
The RSA keys are deliberately tiny so that order-finding can run on a simulator.
A key this small also falls to ordinary trial division; it only shows the method.

shopeasy/src/lib/envelope.ts and frontend/src/lib/envelope.ts speak the same format.
"""

import json
import math
import secrets
import threading
from collections import OrderedDict

import oqs
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

# Each of these has been factored by shor.py on the simulator.
TOY_MODULI = {143: (11, 13), 187: (11, 17), 209: (11, 19), 221: (13, 17), 247: (13, 19)}
MODES = ("classical", "hybrid", "quantum_safe")
KEM_ALGORITHM = "ML-KEM-768"
SECRET_BYTES = 32


def _label(mode: str) -> bytes:
    return f"quantumshield-v1:{mode}".encode()


def generate_toy_key() -> dict:
    """A fresh tiny RSA key. e is chosen so that encryption really changes the 4-bit pieces."""
    n = secrets.choice(list(TOY_MODULI))
    p, q = TOY_MODULI[n]
    phi = (p - 1) * (q - 1)
    while True:
        e = secrets.randbelow(phi - 3) + 3
        if math.gcd(e, phi) == 1 and sum(pow(m, e, n) != m for m in range(16)) >= 10:
            return {"kid": secrets.token_hex(8), "n": n, "e": e, "d": pow(e, -1, phi)}


def wrap_secret(secret: bytes, e: int, n: int) -> list[int]:
    """Textbook RSA, 4 bits at a time (every piece is smaller than N)."""
    return [pow(piece, e, n) for byte in secret for piece in (byte >> 4, byte & 15)]


def unwrap_secret(wrapped: list[int], d: int, n: int) -> bytes:
    pieces = [pow(c, d, n) for c in wrapped]
    if len(pieces) != 2 * SECRET_BYTES or any(m > 15 for m in pieces):
        raise ValueError("wrapped secret does not decrypt with this key")
    return bytes(pieces[i] << 4 | pieces[i + 1] for i in range(0, len(pieces), 2))


def payload_key(mode: str, parts: list[bytes]) -> bytes:
    return HKDF(algorithm=hashes.SHA256(), length=32, salt=None, info=_label(mode)).derive(b"".join(parts))


def decrypt_payload(envelope: dict, parts: list[bytes]) -> dict:
    """Raises cryptography.exceptions.InvalidTag when the secrets are wrong."""
    mode = envelope["mode"]
    plain = AESGCM(payload_key(mode, parts)).decrypt(
        bytes.fromhex(envelope["nonce"]), bytes.fromhex(envelope["ciphertext"]), _label(mode))
    return json.loads(plain)


def validate_envelope(env) -> dict:
    """Reject anything that is not a well-formed envelope with a ValueError."""
    try:
        mode = env["mode"]
        if mode not in MODES:
            raise ValueError("unknown mode")
        bytes.fromhex(env["nonce"]), bytes.fromhex(env["ciphertext"])
        if mode != "quantum_safe":
            rsa = env["rsa"]
            if not (isinstance(rsa["n"], int) and isinstance(rsa["e"], int)):
                raise ValueError("RSA public key must be integers")
            if len(rsa["wrapped"]) != 2 * SECRET_BYTES or not all(isinstance(c, int) for c in rsa["wrapped"]):
                raise ValueError("wrapped secret must be 64 integers")
        if mode != "classical" and len(bytes.fromhex(env["kem"]["ct"])) != 1088:
            raise ValueError("ML-KEM-768 ciphertext must be 1088 bytes")
    except (KeyError, TypeError) as exc:
        raise ValueError(f"not a QuantumShield envelope: missing or invalid {exc}") from exc
    return env


class Receiver:
    """Holds the private keys. Only public keys ever leave it."""

    def __init__(self):
        with oqs.KeyEncapsulation(KEM_ALGORITHM) as kem:
            self.kem_public = kem.generate_keypair()
            self._kem_secret = kem.export_secret_key()
        self._toy_keys: OrderedDict[str, dict] = OrderedDict()
        self._lock = threading.Lock()

    def public_key(self, mode: str) -> dict:
        if mode not in MODES:
            raise ValueError("mode must be classical, hybrid or quantum_safe")
        out = {"mode": mode}
        if mode != "quantum_safe":
            key = generate_toy_key()
            with self._lock:
                self._toy_keys[key["kid"]] = key
                while len(self._toy_keys) > 500:
                    self._toy_keys.popitem(last=False)
            out["rsa"] = {k: key[k] for k in ("kid", "n", "e")}
        if mode != "classical":
            out["kem"] = {"algorithm": KEM_ALGORITHM, "public_key": self.kem_public.hex()}
        return out

    def open(self, envelope: dict) -> dict:
        validate_envelope(envelope)
        mode, parts = envelope["mode"], []
        if mode != "quantum_safe":
            key = self._toy_keys.get(envelope["rsa"].get("kid"))
            if key is None:
                raise ValueError("unknown or expired RSA key id; fetch a new public key")
            parts.append(unwrap_secret(envelope["rsa"]["wrapped"], key["d"], key["n"]))
        if mode != "classical":
            with oqs.KeyEncapsulation(KEM_ALGORITHM, secret_key=self._kem_secret) as kem:
                parts.append(kem.decap_secret(bytes.fromhex(envelope["kem"]["ct"])))
        return decrypt_payload(envelope, parts)


def seal(payment: dict, public: dict) -> dict:
    """Sender side (used by tests and by server-side demos; browsers do this in TypeScript)."""
    mode, parts = public["mode"], []
    env = {"v": 1, "mode": mode}
    if mode != "quantum_safe":
        secret = secrets.token_bytes(SECRET_BYTES)
        rsa = public["rsa"]
        env["rsa"] = {**rsa, "wrapped": wrap_secret(secret, rsa["e"], rsa["n"])}
        parts.append(secret)
    if mode != "classical":
        with oqs.KeyEncapsulation(KEM_ALGORITHM) as kem:
            ct, secret = kem.encap_secret(bytes.fromhex(public["kem"]["public_key"]))
        env["kem"] = {"ct": ct.hex()}
        parts.append(secret)
    nonce = secrets.token_bytes(12)
    body = AESGCM(payload_key(mode, parts)).encrypt(nonce, json.dumps(payment).encode(), _label(mode))
    env["nonce"], env["ciphertext"] = nonce.hex(), body.hex()
    return env
