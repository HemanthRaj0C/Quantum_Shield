"""
What an eavesdropper can really do with a captured envelope.

Everything reported here is computed from the captured bytes while the request
runs. Success means AES-GCM accepted the recovered key; failure means it did not.
"""

import json
import math
import time

import oqs
from cryptography.exceptions import InvalidTag

import channel_crypto as cc
import shor

NOTE = ("These RSA keys are tiny so that Shor's can run on a simulator; ordinary trial division "
        "also breaks them. No one can do this to RSA-2048 today.")


def parse_wire(text: str) -> dict:
    """Find the envelope inside a hex dump copied from Wireshark (or inside plain JSON)."""
    if not isinstance(text, str) or not text.strip() or len(text) > 400_000:
        raise ValueError("paste the hex stream of one captured request")
    raw = text.strip()
    compact = "".join(raw.split()).removeprefix("0x")
    try:
        raw = bytes.fromhex(compact).decode("latin-1")
    except ValueError:
        pass  # not hex: treat it as the JSON text itself
    decoder = json.JSONDecoder()
    for start in (i for i, ch in enumerate(raw) if ch == "{"):
        try:
            value, _ = decoder.raw_decode(raw[start:])
        except ValueError:
            continue
        if isinstance(value, dict):
            value = value.get("envelope", value)
            if "mode" in value and "ciphertext" in value:
                return value
    raise ValueError("no QuantumShield envelope found in that data")


def _step(label: str, detail: str, status: str = "done") -> dict:
    return {"label": label, "detail": detail, "status": status}


def _trial_division(n: int) -> dict:
    start = time.perf_counter()
    p = next(i for i in range(3, math.isqrt(n) + 1, 2) if n % i == 0)
    return {"p": p, "q": n // p, "microseconds": round((time.perf_counter() - start) * 1e6, 1)}


def _wrong_kem_secret(ciphertext: bytes) -> bytes:
    """The attacker has no private key, so the best they can do is try a key of their own."""
    with oqs.KeyEncapsulation(cc.KEM_ALGORITHM) as kem:
        kem.generate_keypair()
        return kem.decap_secret(ciphertext)


def _try_decrypt(env: dict, parts: list[bytes]):
    try:
        return cc.decrypt_payload(env, parts)
    except InvalidTag:
        return None


def run_attack(envelope: dict) -> dict:
    env = cc.validate_envelope(envelope)
    mode, started = env["mode"], time.perf_counter()
    size = len(json.dumps(env, separators=(",", ":")))
    fields = [f"mode={mode}"]
    if "rsa" in env:
        fields.append(f"RSA public key N={env['rsa']['n']}, e={env['rsa']['e']}, 64 wrapped numbers")
    if "kem" in env:
        fields.append(f"ML-KEM-768 ciphertext ({len(env['kem']['ct']) // 2} bytes)")
    fields.append(f"AES-GCM ciphertext ({len(env['ciphertext']) // 2} bytes)")
    steps = [_step("Read the captured request", f"{size} bytes on the wire: " + "; ".join(fields) + ".")]
    out = {"mode": mode, "steps": steps, "shor": None, "recovered": None, "circuit": None,
           "classical_check": None, "note": None}

    rsa_secret = None
    if "rsa" in env:
        n, e = env["rsa"]["n"], env["rsa"]["e"]
        result = shor.factor(n)
        out["shor"], out["note"] = result, NOTE
        out["classical_check"] = _trial_division(n)
        tried = "; ".join(f"a={t['a']}: {t['outcome']}" for t in result["attempts"])
        steps.append(_step(
            "Run Shor's order-finding",
            f"{result['attempts'][-1]['qubits']}-qubit circuit, {result['attempts'][-1]['shots']} shots, "
            f"{result['seconds']} s. {tried}.",
            "broken" if result["success"] else "held"))
        out["circuit"] = {"n": n, "a": result["attempts"][-1]["a"]}
        if result["success"]:
            p, q = result["p"], result["q"]
            phi = (p - 1) * (q - 1)
            if math.gcd(e, phi) != 1:
                raise ValueError("the public exponent does not match this modulus")
            d = pow(e, -1, phi)
            rsa_secret = cc.unwrap_secret(env["rsa"]["wrapped"], d, n)
            steps.append(_step("Rebuild the private key",
                               f"d = e^-1 mod (p-1)(q-1) = {d}, from p={p} and q={q}.", "broken"))
            steps.append(_step("Unwrap the RSA-protected secret",
                               f"Recovered {len(rsa_secret)} bytes, starting {rsa_secret[:6].hex()}...", "broken"))

    if "kem" in env:
        ct = bytes.fromhex(env["kem"]["ct"])
        steps.append(_step(
            "Look for something to factor in the ML-KEM part",
            "There is no modulus N = p x q here. ML-KEM rests on a lattice problem (Module-LWE), "
            "so Shor's factoring has no input. No practical attack on ML-KEM-768 is known.", "held"))
        guess = _wrong_kem_secret(ct)
        parts = ([rsa_secret] if rsa_secret else []) + [guess]
        out["recovered"] = _try_decrypt(env, parts)
        steps.append(_step(
            "Try to decrypt anyway",
            "Decapsulated with a key of the attacker's own and tried AES-256-GCM: "
            + ("it decrypted." if out["recovered"] else "authentication failed, nothing recovered."),
            "broken" if out["recovered"] else "held"))
    elif rsa_secret:
        out["recovered"] = _try_decrypt(env, [rsa_secret])
        steps.append(_step(
            "Decrypt the payment",
            "AES-256-GCM accepted the key, so the recovered data is exactly what was sent."
            if out["recovered"] else "AES-256-GCM rejected the key.",
            "broken" if out["recovered"] else "held"))

    if out["recovered"]:
        out["verdict"], out["verdict_color"] = "BROKEN: payment recovered", "red"
        out["explanation"] = "The payment was protected only by a tiny RSA key, and order-finding recovered it."
    elif mode == "hybrid" and rsa_secret:
        out["verdict"], out["verdict_color"] = "HELD: RSA half broken, payment still protected", "green"
        out["explanation"] = "The AES key needs both secrets. Recovering the RSA one is not enough."
    elif mode == "hybrid":
        out["verdict"], out["verdict_color"] = "HELD: attack failed", "green"
        out["explanation"] = ("Order-finding did not produce the RSA factors this time. "
                              "Even with them, the ML-KEM secret would still be missing.")
    elif mode == "classical":
        out["verdict"], out["verdict_color"] = "NOT BROKEN this run", "orange"
        out["explanation"] = "Order-finding did not produce factors this time. Run it again."
    else:
        out["verdict"], out["verdict_color"] = "HELD: attack failed", "green"
        out["explanation"] = "The captured request contains nothing that Shor's algorithm can work on."
    out["seconds"] = round(time.perf_counter() - started, 2)
    return out
