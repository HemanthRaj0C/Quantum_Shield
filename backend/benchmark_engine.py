"""
benchmark_engine.py
──────────────────────────────────────────────────────────────────────────────
Runs N transactions through both RSA-2048 and CRYSTALS-Kyber-768.
Collects timing metrics and returns chart-ready structured data.

Key pairs are generated ONCE before the loop — the benchmark measures
per-transaction encryption/decryption time, not key generation time
(key gen is a one-time setup cost, not per-transaction).
──────────────────────────────────────────────────────────────────────────────
"""

from classical_encryptor import ClassicalEncryptor
from pqc_encryptor import PQCEncryptor
from transaction_factory import load_transactions, serialize_transaction
import statistics
from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat
import time


KEYGEN_RUNS = 9


class BenchmarkEngine:

    def run(self, n: int = 1000) -> dict:
        """
        Run n transactions through both RSA and Kyber.
        Returns structured metrics + chart-ready data.
        """
        transactions = load_transactions()[:n]

        rsa_enc = ClassicalEncryptor()
        kyber_enc = PQCEncryptor()

        # Key generation — one timing is mostly luck (RSA searches for random primes),
        # so report the median of several.
        def median_keygen(enc) -> dict:
            runs = [enc.generate_keypair() for _ in range(KEYGEN_RUNS)]
            return {**runs[-1], "key_gen_time_ms": statistics.median(r["key_gen_time_ms"] for r in runs)}

        rsa_keygen = median_keygen(rsa_enc)
        kyber_keygen = median_keygen(kyber_enc)

        rsa_metrics = {"encrypt_times": [], "decrypt_times": []}
        kyber_metrics = {"encap_times": [], "decap_times": []}

        start_total = time.perf_counter()

        for i, txn in enumerate(transactions):
            data = serialize_transaction(txn)

            # RSA encrypt + decrypt
            rsa_result = rsa_enc.encrypt(data)
            rsa_dec = rsa_enc.decrypt(rsa_result["ciphertext"])
            rsa_metrics["encrypt_times"].append(rsa_result["encryption_time_ms"])
            rsa_metrics["decrypt_times"].append(rsa_dec["decryption_time_ms"])

            # Kyber encapsulate + decapsulate
            kyber_result = kyber_enc.encapsulate()
            kyber_dec = kyber_enc.decapsulate(kyber_result["ciphertext"])
            kyber_metrics["encap_times"].append(kyber_result["encapsulation_time_ms"])
            kyber_metrics["decap_times"].append(kyber_dec["decapsulation_time_ms"])

        total_elapsed = (time.perf_counter() - start_total) * 1000

        def stats(lst: list[float]) -> dict:
            n = len(lst)
            sorted_lst = sorted(lst)
            mean = statistics.mean(lst)
            stdev = statistics.stdev(lst) if n > 1 else 0.0

            def percentile(p: float) -> float:
                idx = (p / 100) * (n - 1)
                lo, hi = int(idx), min(int(idx) + 1, n - 1)
                return round(sorted_lst[lo] + (idx - lo) * (sorted_lst[hi] - sorted_lst[lo]), 3)

            # 95% confidence interval: mean ± 1.96 × (stdev / √n)
            margin = 1.96 * (stdev / (n ** 0.5)) if n > 1 else 0.0

            return {
                "mean":   round(mean, 3),
                "median": percentile(50),
                "min":    round(min(lst), 3),
                "max":    round(max(lst), 3),
                "stdev":  round(stdev, 3),
                "p95":    percentile(95),
                "p99":    percentile(99),
                "confidence_interval_95": [
                    round(mean - margin, 3),
                    round(mean + margin, 3),
                ],
                "throughput_per_sec": round(1000 / mean, 1) if mean > 0 else 0,
                "sample_size": n,
            }

        rsa_enc_stats = stats(rsa_metrics["encrypt_times"])
        rsa_dec_stats = stats(rsa_metrics["decrypt_times"])
        kyber_enc_stats = stats(kyber_metrics["encap_times"])
        kyber_dec_stats = stats(kyber_metrics["decap_times"])

        return {
            "n_transactions": n,
            "total_benchmark_time_ms": round(total_elapsed, 1),
            "rsa": {
                "algorithm": "RSA-2048",
                "quantum_resistant": False,
                "public_key_size_bytes": len(rsa_enc.public_key.public_bytes(Encoding.DER, PublicFormat.SubjectPublicKeyInfo)),
                "ciphertext_size_bytes": rsa_result["ciphertext_size_bytes"],
                "key_gen_time_ms": rsa_keygen["key_gen_time_ms"],
                "key_size_bits": 2048,
                "encryption": rsa_enc_stats,
                "decryption": rsa_dec_stats,
            },
            "kyber": {
                "algorithm": "ML-KEM-768",
                "quantum_resistant": True,
                "nist_category": 3,
                "ciphertext_size_bytes": kyber_result["ciphertext_size_bytes"],
                "nist_standard": "FIPS 203",
                "key_gen_time_ms": kyber_keygen["key_gen_time_ms"],
                "public_key_size_bytes": kyber_keygen["public_key_size_bytes"],
                "encapsulation": kyber_enc_stats,
                "decapsulation": kyber_dec_stats,
            },
            "chart_data": [
                {"metric": f"Key generation (ms, median of {KEYGEN_RUNS})", "RSA-2048": rsa_keygen["key_gen_time_ms"],
                 "ML-KEM-768": kyber_keygen["key_gen_time_ms"]},
                {"metric": "Encrypt / encapsulate (ms)", "RSA-2048": rsa_enc_stats["mean"],
                 "ML-KEM-768": kyber_enc_stats["mean"]},
                {"metric": "Decrypt / decapsulate (ms)", "RSA-2048": rsa_dec_stats["mean"],
                 "ML-KEM-768": kyber_dec_stats["mean"]},
            ],
            "comparison": {
                "key_gen": faster(rsa_keygen["key_gen_time_ms"], kyber_keygen["key_gen_time_ms"]),
                "encryption": faster(rsa_enc_stats["mean"], kyber_enc_stats["mean"]),
                "decryption": faster(rsa_dec_stats["mean"], kyber_dec_stats["mean"]),
            },
        }


def faster(rsa_ms: float, kem_ms: float) -> dict:
    """Which side was faster in this run, and by how much."""
    winner = "RSA-2048" if rsa_ms < kem_ms else "ML-KEM-768"
    slow, quick = max(rsa_ms, kem_ms), min(rsa_ms, kem_ms)
    times = round(slow / quick, 1) if quick > 0 else None
    if times is not None and times < 1.1:  # too close to call on one run
        return {"winner": "about the same", "times": None}
    return {"winner": winner, "times": times}


if __name__ == "__main__":
    print(BenchmarkEngine().run(n=10)["comparison"])
