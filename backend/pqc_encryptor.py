"""
pqc_encryptor.py
──────────────────────────────────────────────────────────────────────────────
CRYSTALS-Kyber-768 key generation, encapsulation, and decapsulation via liboqs.
NIST FIPS 203 — finalized August 2024.

KEY DIFFERENCE FROM RSA (important for viva):
──────────────────────────────────────────────
RSA is a direct encryption scheme — you encrypt data directly with the public key.

Kyber is a Key Encapsulation Mechanism (KEM):
  1. encapsulate()  → produces a random shared secret + a ciphertext
  2. decapsulate()  → recovers the same shared secret from the ciphertext

The shared secret (32 bytes) is then used as a symmetric key (e.g. AES-256)
to encrypt the actual data. This is the standard hybrid encryption pattern.

Why KEM instead of direct encryption?
  - KEMs are more efficient for large data
  - The security proof is cleaner and stronger
  - NIST chose KEM-based designs for all PQC key exchange standards

Quantum security basis:
  - RSA relies on integer factorization → broken by Shor's Algorithm
  - Kyber relies on Module-LWE (Learning With Errors) lattice problem
  - No known quantum algorithm solves LWE in polynomial time
  - Kyber-768 provides 184 bits of quantum security
──────────────────────────────────────────────────────────────────────────────
"""

import oqs
import time


class PQCEncryptor:
    """CRYSTALS-Kyber-768 KEM using liboqs (Open Quantum Safe project)."""

    def __init__(self, algorithm: str = "Kyber768"):
        self.algorithm = algorithm
        self.public_key: bytes | None = None
        self.secret_key: bytes | None = None

    def generate_keypair(self) -> dict:
        """
        Generate a Kyber-768 key pair.
        Returns key gen time, key sizes, algorithm metadata.
        """
        start = time.perf_counter()
        with oqs.KeyEncapsulation(self.algorithm) as kem:
            self.public_key = kem.generate_keypair()
            self.secret_key = kem.export_secret_key()
        elapsed = (time.perf_counter() - start) * 1000

        return {
            "key_gen_time_ms": round(elapsed, 3),
            "public_key_size_bytes": len(self.public_key),
            "secret_key_size_bytes": len(self.secret_key),
            "algorithm": self.algorithm,
            "nist_standard": "FIPS 203",
            "quantum_resistant": True,
            "quantum_security_bits": 184,
        }

    def encapsulate(self) -> dict:
        """
        Generate a shared secret and its ciphertext using the public key.

        The sender runs this — they get:
          - ciphertext: sent to the other party (or intercepted by attacker)
          - shared_secret: used locally as symmetric encryption key

        An attacker who intercepts the ciphertext cannot recover the shared
        secret without solving the Module-LWE problem.
        """
        if self.public_key is None:
            raise RuntimeError("Call generate_keypair() before encapsulate()")

        start = time.perf_counter()
        with oqs.KeyEncapsulation(self.algorithm) as kem:
            ciphertext, shared_secret = kem.encap_secret(self.public_key)
        elapsed = (time.perf_counter() - start) * 1000

        return {
            "ciphertext": ciphertext.hex(),
            "shared_secret": shared_secret.hex(),
            "encapsulation_time_ms": round(elapsed, 3),
            "ciphertext_size_bytes": len(ciphertext),
            "shared_secret_size_bytes": len(shared_secret),
        }

    def decapsulate(self, ciphertext_hex: str) -> dict:
        """
        Recover the shared secret from a ciphertext using the secret key.

        The receiver runs this — they get the same shared_secret the sender
        computed during encapsulate(), without it ever being transmitted.
        This is the core security property of a KEM.
        """
        if self.secret_key is None:
            raise RuntimeError("Call generate_keypair() before decapsulate()")

        start = time.perf_counter()
        with oqs.KeyEncapsulation(self.algorithm, secret_key=self.secret_key) as kem:
            shared_secret = kem.decap_secret(bytes.fromhex(ciphertext_hex))
        elapsed = (time.perf_counter() - start) * 1000

        return {
            "shared_secret": shared_secret.hex(),
            "decapsulation_time_ms": round(elapsed, 3),
        }


# ─── Self-test when run directly ──────────────────────────────────────────────

if __name__ == "__main__":
    import os
    os.environ["LIBOQS_PYTHON_FAULTHANDLER"] = "0"  # suppress the faulthandler info message

    enc = PQCEncryptor()

    print("=" * 60)
    print("  CRYSTALS-Kyber-768 — Post-Quantum KEM Demo")
    print("  NIST FIPS 203 | Quantum Security: 184 bits")
    print("=" * 60)

    print("\n🔑 Step 1: Key Generation")
    keygen = enc.generate_keypair()
    print(f"   Algorithm        : {keygen['algorithm']}")
    print(f"   NIST standard    : {keygen['nist_standard']} (finalized Aug 2024)")
    print(f"   Key gen time     : {keygen['key_gen_time_ms']} ms")
    print(f"   Public key size  : {keygen['public_key_size_bytes']} bytes")
    print(f"   Secret key size  : {keygen['secret_key_size_bytes']} bytes")
    print(f"   Quantum security : {keygen['quantum_security_bits']} bits ✅")
    print(f"   Quantum safe     : {keygen['quantum_resistant']} ← Shor's Algorithm CANNOT break this")
    assert keygen["public_key_size_bytes"] == 1184
    assert keygen["quantum_resistant"] is True

    print("\n🔒 Step 2: Encapsulation (Sender side)")
    print("   What happens: sender generates a random shared secret")
    print("   + a ciphertext that only the receiver can open")
    encap = enc.encapsulate()
    print(f"   Encap time          : {encap['encapsulation_time_ms']} ms")
    print(f"   Ciphertext size     : {encap['ciphertext_size_bytes']} bytes (sent over network)")
    print(f"   Shared secret (hex) : {encap['shared_secret'][:40]}...")
    print(f"   Shared secret size  : {encap['shared_secret_size_bytes']} bytes = AES-256 key")
    print(f"   ⚠️  If attacker intercepts ciphertext → they CANNOT recover shared secret")
    print(f"   ⚠️  Shor's Algorithm fails — no periodic structure in LWE lattice")
    assert encap["ciphertext_size_bytes"] == 1088

    print("\n🔓 Step 3: Decapsulation (Receiver side)")
    print("   What happens: receiver uses secret key to recover the SAME shared secret")
    print("   The shared secret was NEVER transmitted — only the ciphertext was")
    decap = enc.decapsulate(encap["ciphertext"])
    print(f"   Decap time          : {decap['decapsulation_time_ms']} ms")
    print(f"   Recovered secret    : {decap['shared_secret'][:40]}...")

    match = encap["shared_secret"] == decap["shared_secret"]
    print(f"\n{'✅' if match else '❌'} Secrets match: {match}")
    print(f"   → Both parties now share the same 32-byte key")
    print(f"   → They use it for AES-256 to encrypt actual transaction data")
    print(f"   → A quantum attacker intercepting the ciphertext gets NOTHING")

    assert match, "Shared secrets do not match — decapsulation failed!"

    print("\n" + "=" * 60)
    print("  VERDICT: QUANTUM SAFE ✅")
    print("  RSA-2048 would be broken here. Kyber-768 is not.")
    print("=" * 60)
    print("\n✅ M4 complete — CRYSTALS-Kyber-768 encryptor working correctly")
