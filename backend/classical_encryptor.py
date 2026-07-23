"""
classical_encryptor.py
──────────────────────────────────────────────────────────────────────────────
RSA-2048 key generation, encryption, and decryption with timing.

This is the QUANTUM-VULNERABLE baseline for comparison with CRYSTALS-Kyber-768.
RSA security relies on the integer factorization problem — solvable in
polynomial time by Shor's Algorithm on a sufficiently powerful quantum computer.

Important: RSA-OAEP can only encrypt data smaller than the key size minus
padding overhead (~190 bytes max for RSA-2048 with OAEP-SHA256).
In a real hybrid system you would encrypt a symmetric key with RSA, then
encrypt the actual data with AES. Here we truncate to 190 bytes to keep
the benchmark focused on RSA timing characteristics.
──────────────────────────────────────────────────────────────────────────────
"""

from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.hazmat.primitives import hashes
import time


class ClassicalEncryptor:
    """RSA-2048 encryptor using OAEP-SHA256 padding."""

    def __init__(self):
        self.private_key = None
        self.public_key = None
        self.key_size = 2048

    def generate_keypair(self) -> dict:
        """
        Generate a fresh RSA-2048 key pair.
        Returns key gen time in milliseconds and key size in bits.
        """
        start = time.perf_counter()
        self.private_key = rsa.generate_private_key(
            public_exponent=65537,
            key_size=self.key_size,
        )
        self.public_key = self.private_key.public_key()
        elapsed = (time.perf_counter() - start) * 1000

        return {
            "key_gen_time_ms": round(elapsed, 3),
            "key_size_bits": self.key_size,
            "quantum_resistant": False,
            "quantum_security_bits": 0,
            "algorithm": "RSA-2048",
            "padding": "OAEP-SHA256",
        }

    def encrypt(self, data: bytes) -> dict:
        """
        Encrypt data with RSA-OAEP.
        Truncates input to 190 bytes — the max payload for RSA-2048 + OAEP-SHA256.
        Returns ciphertext hex, encryption time, and ciphertext size.
        """
        if self.public_key is None:
            raise RuntimeError("Call generate_keypair() before encrypt()")

        # RSA-2048 with OAEP-SHA256: max plaintext = (2048/8) - 2*32 - 2 = 190 bytes
        data_chunk = data[:190]

        start = time.perf_counter()
        ciphertext = self.public_key.encrypt(
            data_chunk,
            padding.OAEP(
                mgf=padding.MGF1(algorithm=hashes.SHA256()),
                algorithm=hashes.SHA256(),
                label=None,
            ),
        )
        elapsed = (time.perf_counter() - start) * 1000

        return {
            "ciphertext": ciphertext.hex(),
            "encryption_time_ms": round(elapsed, 3),
            "ciphertext_size_bytes": len(ciphertext),
            "plaintext_size_bytes": len(data_chunk),
        }

    def decrypt(self, ciphertext_hex: str) -> dict:
        """
        Decrypt RSA-OAEP ciphertext.
        Returns recovered plaintext and decryption time.
        """
        if self.private_key is None:
            raise RuntimeError("Call generate_keypair() before decrypt()")

        start = time.perf_counter()
        plaintext = self.private_key.decrypt(
            bytes.fromhex(ciphertext_hex),
            padding.OAEP(
                mgf=padding.MGF1(algorithm=hashes.SHA256()),
                algorithm=hashes.SHA256(),
                label=None,
            ),
        )
        elapsed = (time.perf_counter() - start) * 1000

        return {
            "plaintext": plaintext.decode("utf-8", errors="replace"),
            "decryption_time_ms": round(elapsed, 3),
        }


# ─── Self-test when run directly ──────────────────────────────────────────────

if __name__ == "__main__":
    enc = ClassicalEncryptor()

    print("🔑 Generating RSA-2048 key pair...")
    keygen = enc.generate_keypair()
    print(f"   Key gen time : {keygen['key_gen_time_ms']} ms")
    print(f"   Key size     : {keygen['key_size_bits']} bits")
    print(f"   Quantum safe : {keygen['quantum_resistant']}")
    assert keygen["key_gen_time_ms"] > 0
    assert keygen["key_size_bits"] == 2048

    test_data = b"UPI|Aarav Sharma->Priya Patel|4500|SBI|2026-01-03T10:15:30Z"
    print(f"\n🔒 Encrypting: {test_data[:60]}")
    enc_result = enc.encrypt(test_data)
    print(f"   Encrypt time     : {enc_result['encryption_time_ms']} ms")
    print(f"   Ciphertext size  : {enc_result['ciphertext_size_bytes']} bytes")
    print(f"   Ciphertext (hex) : {enc_result['ciphertext'][:40]}...")
    assert enc_result["ciphertext_size_bytes"] == 256  # RSA-2048 always 256 bytes
    assert len(enc_result["ciphertext"]) == 512         # hex = 2 chars per byte

    print(f"\n🔓 Decrypting ciphertext...")
    dec_result = enc.decrypt(enc_result["ciphertext"])
    print(f"   Decrypt time  : {dec_result['decryption_time_ms']} ms")
    print(f"   Recovered     : {dec_result['plaintext'][:60]}")
    assert dec_result["plaintext"] == test_data[:190].decode("utf-8")

    print("\n✅ M3 complete — RSA-2048 encryptor working correctly")
