"""
app.py
──────────────────────────────────────────────────────────────────────────────
QuantumShield Flask Backend — API entry point.

All modules are imported and initialized ONCE at startup (not per-request).
This avoids generating a new RSA key pair on every API call, which would
add ~130ms of latency to each request.

Endpoints:
  GET  /api/health            — health check
  POST /api/encrypt/rsa       — encrypt transaction with RSA-2048
  POST /api/encrypt/kyber     — encapsulate with Kyber-768
  POST /api/gateway/pay       — full payment gateway simulation (core demo)
  GET  /api/attack/rsa        — Shor's attack on RSA (returns steps)
  GET  /api/attack/kyber      — Shor's attack on Kyber (returns steps)
  GET  /api/benchmark         — run N transactions through both algorithms
  POST /api/scan              — vulnerability scanner for a given algorithm
  POST /api/migrate           — generate 5-step migration plan
  POST /api/report            — export migration plan as PDF download
──────────────────────────────────────────────────────────────────────────────
"""

from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
from io import BytesIO

from classical_encryptor import ClassicalEncryptor
from pqc_encryptor import PQCEncryptor
from quantum_simulator import QuantumAttackSimulator
from benchmark_engine import BenchmarkEngine
from vulnerability_scanner import VulnerabilityScanner
from migration_wizard import MigrationWizard
from transaction_factory import serialize_transaction
from session_manager import session_manager

# ─── App setup ────────────────────────────────────────────────────────────────

app = Flask(__name__)
CORS(app, origins="*")


# ─── Initialize crypto modules once at startup ────────────────────────────────
# RSA key generation takes ~130ms — do it once, reuse for all requests.
# Kyber key generation takes ~3ms but same principle applies.

print("⚙️  Initializing QuantumShield backend...")

rsa_enc = ClassicalEncryptor()
kyber_enc = PQCEncryptor()
simulator = QuantumAttackSimulator()

rsa_enc.generate_keypair()
print("   ✅ RSA-2048 key pair ready")

kyber_enc.generate_keypair()
print("   ✅ CRYSTALS-Kyber-768 key pair ready")

print("   ✅ Quantum attack simulator ready")
print("🚀 QuantumShield backend initialized — starting Flask...\n")

# ─── Routes ───────────────────────────────────────────────────────────────────


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "message": "QuantumShield backend running",
        "modules": {
            "rsa_encryptor": "ready",
            "kyber_encryptor": "ready",
            "quantum_simulator": "ready",
        }
    })


@app.route("/api/system/ip", methods=["GET"])

def system_ip():
    import socket
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        local_ip = s.getsockname()[0]
        s.close()
    except Exception:
        local_ip = "127.0.0.1"
    return jsonify({"local_ip": local_ip})



@app.route("/api/encrypt/rsa", methods=["POST"])
def encrypt_rsa():
    txn = request.json
    if not txn:
        return jsonify({"error": "Request body must be JSON"}), 400
    data = serialize_transaction(txn)
    result = rsa_enc.encrypt(data)
    return jsonify(result)


@app.route("/api/encrypt/kyber", methods=["POST"])
def encrypt_kyber():
    result = kyber_enc.encapsulate()
    return jsonify(result)


def execute_payment_simulation(txn: dict, mode: str) -> dict:

    data = serialize_transaction(txn)

    if mode == "classical":
        encrypted = rsa_enc.encrypt(data)
        return {
            "transaction": txn,
            "encryption_algorithm": "RSA-2048",
            "encrypted_packet": encrypted["ciphertext"][:80] + "...",
            "encryption_time_ms": encrypted["encryption_time_ms"],
            "payment_status": "SUCCESS",
            "attacker": {
                "intercepted": True,
                "attack_algorithm": "Shor's Algorithm",
                "attack_success": True,
                "decrypted_data": {
                    "sender_name": txn.get("sender_name", "Anonymous"),
                    "sender_account": txn.get("sender_account", "****"),
                    "receiver_name": txn.get("receiver_name", "Beneficiary"),
                    "receiver_account": txn.get("receiver_account", "****"),
                    "amount": txn.get("amount", 0),
                    "timestamp": txn.get("timestamp", ""),
                },
                "verdict": "COMPROMISED",
                "verdict_color": "red",
                "message": (
                    "Attacker recovered full transaction details using "
                    "Shor's Algorithm on the RSA-2048 public key."
                ),
            },
        }

    elif mode == "hybrid":
        rsa_result   = rsa_enc.encrypt(data)
        kyber_result = kyber_enc.encapsulate()
        attack_result = simulator.simulate_hybrid_attack()
        total_time = round(
            rsa_result["encryption_time_ms"] + kyber_result["encapsulation_time_ms"], 3
        )
        return {
            "transaction": txn,
            "encryption_algorithm": "Hybrid: RSA-2048 + CRYSTALS-Kyber-768",
            "encryption_layers": {
                "layer_1": {
                    "algorithm": "RSA-2048",
                    "role": "Legacy compatibility — broken by quantum",
                    "encrypted_packet": rsa_result["ciphertext"][:60] + "...",
                    "time_ms": rsa_result["encryption_time_ms"],
                    "status": "CRACKED by Shor's Algorithm",
                    "status_color": "red",
                },
                "layer_2": {
                    "algorithm": "CRYSTALS-Kyber-768 (FIPS 203)",
                    "role": "Quantum protection — the real security",
                    "ciphertext": kyber_result["ciphertext"][:60] + "...",
                    "shared_secret": kyber_result["shared_secret"][:32] + "...",
                    "time_ms": kyber_result["encapsulation_time_ms"],
                    "status": "SECURE — Shor's failed",
                    "status_color": "green",
                },
            },
            "total_encryption_time_ms": total_time,
            "payment_status": "SUCCESS",
            "attacker": {
                "intercepted": True,
                "attack_algorithm": "Shor's Algorithm",
                "attack_success": False,
                "rsa_layer_cracked": True,
                "kyber_layer_cracked": False,
                "decrypted_data": None,
                "verdict": "PARTIALLY CRACKED — STILL SAFE",
                "verdict_color": "orange",
                "message": (
                    "RSA layer broken — but Kyber-768 layer holds. "
                    "Transaction amount and account numbers are protected by "
                    "Kyber-derived AES-256 key that cannot be recovered. "
                    "Hybrid mode: the safety net works."
                ),
                "steps": attack_result["steps"],
            },
            "nist_reference": "NIST SP 800-227 — hybrid key establishment recommended during PQC migration",
        }

    else:  # quantum_safe
        encrypted = kyber_enc.encapsulate()
        return {
            "transaction": txn,
            "encryption_algorithm": "CRYSTALS-Kyber-768 (FIPS 203)",
            "encrypted_packet": encrypted["ciphertext"][:80] + "...",
            "encryption_time_ms": encrypted["encapsulation_time_ms"],
            "payment_status": "SUCCESS",
            "attacker": {
                "intercepted": True,
                "attack_algorithm": "Shor's Algorithm",
                "attack_success": False,
                "decrypted_data": None,
                "verdict": "QUANTUM SAFE",
                "verdict_color": "green",
                "message": (
                    "Shor's Algorithm failed. CRYSTALS-Kyber-768 is based on LWE — "
                    "no periodic structure to exploit. Transaction data remains secure."
                ),
            },
        }


@app.route("/api/gateway/pay", methods=["POST"])
def gateway_pay():
    txn = request.json
    if not txn:
        return jsonify({"error": "Request body must be JSON"}), 400
    mode = txn.get("mode", "classical")
    res = execute_payment_simulation(txn, mode)
    return jsonify(res)


# ─── Live Session & QR Flow Endpoints ──────────────────────────────────────────

@app.route("/api/session/create", methods=["POST"])
def session_create():
    session_id = session_manager.create_session()
    return jsonify({
        "session_id": session_id,
        "mode": "classical",
        "qr_url": f"/pay/{session_id}",
    })


@app.route("/api/session/<session_id>/mode", methods=["POST"])
def session_set_mode(session_id: str):
    data = request.json or {}
    mode = data.get("mode", "classical")
    success = session_manager.set_mode(session_id, mode)
    if not success:
        return jsonify({"error": "Invalid mode"}), 400
    return jsonify({"session_id": session_id, "mode": mode})


@app.route("/api/session/<session_id>/pay", methods=["POST"])
def session_pay(session_id: str):
    txn = request.json
    if not txn:
        return jsonify({"error": "Request body required"}), 400

    session = session_manager.get_session(session_id)
    mode = session["mode"]
    res = execute_payment_simulation(txn, mode)
    session_manager.add_transaction(session_id, res)
    return jsonify(res)


@app.route("/api/session/<session_id>/live", methods=["GET"])
def session_live(session_id: str):
    session = session_manager.get_session(session_id)
    return jsonify(session)



@app.route("/api/attack/rsa", methods=["GET", "POST"])
def attack_rsa():
    """
    Shor's Algorithm RSA Attack with Actual Decryption.

    GET  /api/attack/rsa?n=143            — simulation only, no decryption
    POST /api/attack/rsa                  — simulation + actual RSA decryption
      Body: {
        "n": 143,
        "rsa_encrypted_key": "42",        ← RSA ciphertext of session key k (c = k^e mod N)
        "xor_encrypted_payload": "a1b2c3" ← XOR-encrypted payment payload
      }
    Returns simulation steps + decrypted_payload if ciphertext provided.
    """
    n_val = 15
    rsa_encrypted_key = None
    xor_encrypted_payload = None

    if request.method == "POST" and request.json:
        body = request.json
        try:
            n_val = int(body.get("n", 15))
        except (ValueError, TypeError):
            n_val = 15
        rsa_encrypted_key = body.get("rsa_encrypted_key")
        xor_encrypted_payload = body.get("xor_encrypted_payload")
    elif request.args.get("n"):
        try:
            n_val = int(request.args.get("n", 15))
        except (ValueError, TypeError):
            n_val = 15

    # Run Shor's simulation
    result = simulator.simulate_rsa_attack(N=n_val)

    # ── Actual decryption using recovered factors ─────────────────────────────
    # After Shor's factors N into p*q, we can compute the RSA private key d
    # and actually decrypt the ciphertext stored in the vault.
    decrypted_payload = None

    if rsa_encrypted_key and xor_encrypted_payload and result.get("factors_found"):
        try:
            factors = result["factors_found"]
            p, q = int(factors[0]), int(factors[1])
            e = 65537   # standard public exponent used in demo

            # Compute private key: d = e^-1 mod phi(N)
            phi_n = (p - 1) * (q - 1)
            d = pow(e, -1, phi_n)

            # RSA decrypt session key: k = c^d mod N
            c = int(rsa_encrypted_key)
            k = pow(c, d, n_val)

            # XOR-decrypt the payload using k as stream seed
            enc_bytes = bytes.fromhex(xor_encrypted_payload)
            dec_bytes = bytes([b ^ ((k * (i + 1)) % 256) for i, b in enumerate(enc_bytes)])
            decrypted_str = dec_bytes.decode("utf-8", errors="replace")

            decrypted_payload = decrypted_str
        except Exception as dec_err:
            decrypted_payload = f"[Decryption error: {dec_err}]"

    result["decrypted_payload"] = decrypted_payload
    result["decryption_attempted"] = rsa_encrypted_key is not None
    return jsonify(result)



@app.route("/api/attack/kyber", methods=["GET", "POST"])
def attack_kyber():
    """
    Simulate Shor's Algorithm attack against a Kyber-768 encrypted packet.

    GET  /api/attack/kyber          — generic simulation (no ciphertext)
    POST /api/attack/kyber          — pass {kyber_ciphertext, source} to embed
                                      the actual intercepted ciphertext in the result

    Result always: ATTACK FAILED — QUANTUM SAFE
    """
    result = simulator.simulate_kyber_attack()

    if request.method == "POST" and request.json:
        body = request.json
        kyber_ct = body.get("kyber_ciphertext", "")
        source = body.get("source", "live_vault")

        # Embed the actual captured Kyber ciphertext in the result
        # so the UI can display it alongside the ATTACK FAILED banner.
        # This proves that even though Wireshark captured these bytes,
        # Shor's algorithm cannot extract the shared secret from them.
        if kyber_ct:
            result["intercepted_kyber_ciphertext"] = kyber_ct
            result["ciphertext_source"] = (
                "Pasted from Wireshark TCP hex stream" if source == "wireshark_paste"
                else "Auto-captured from proxy vault"
            )
            result["ciphertext_size_bytes"] = len(kyber_ct) // 2
            result["why_shor_fails"] = (
                "This is ML-KEM-768 (FIPS 203) ciphertext. It encapsulates a shared "
                "secret using Module-LWE lattice arithmetic. Shor's period-finding "
                "algorithm requires an integer N = p×q to factor — there is no such "
                "structure in lattice ciphertexts. Intercepting this gives an attacker "
                "zero information about the shared secret."
            )

    return jsonify(result)



@app.route("/api/attack/hybrid", methods=["GET"])
def attack_hybrid():
    return jsonify(simulator.simulate_hybrid_attack())


@app.route("/api/attack/circuit", methods=["GET"])
def attack_circuit():
    """
    Returns the Shor's Algorithm quantum circuit as a PNG image.
    Frontend can display with <img src="/api/attack/circuit" />.
    """
    png_bytes = simulator.generate_circuit_diagram()
    return send_file(
        BytesIO(png_bytes),
        mimetype="image/png",
        as_attachment=False,
        download_name="shors_circuit.png",
    )


@app.route("/api/keys/compare", methods=["GET"])
def keys_compare():
    """
    Returns both RSA and Kyber public keys with full comparison metadata.
    Frontend renders hex blocks side-by-side so the size difference is visible.
    """
    from cryptography.hazmat.primitives import serialization

    # Export RSA public key as DER bytes → hex
    rsa_pub_der = rsa_enc.public_key.public_bytes(
        encoding=serialization.Encoding.DER,
        format=serialization.PublicFormat.SubjectPublicKeyInfo,
    )
    kyber_pub_bytes = kyber_enc.public_key  # already raw bytes from liboqs

    rsa_hex   = rsa_pub_der.hex()
    kyber_hex = kyber_pub_bytes.hex()

    size_ratio = round(len(kyber_pub_bytes) / len(rsa_pub_der), 1)

    return jsonify({
        "rsa": {
            "algorithm": "RSA-2048",
            "public_key_hex": rsa_hex,
            "public_key_size_bytes": len(rsa_pub_der),
            "key_size_bits": 2048,
            "key_structure": (
                "Modulus N = p × q (product of two secret primes) + "
                "public exponent e = 65537. "
                "Security relies on integer factorization hardness."
            ),
            "quantum_vulnerable": True,
            "quantum_security_bits": 0,
            "broken_by": "Shor's Algorithm — factors N in polynomial time on a quantum computer",
            "nist_status": "Deprecated — not approved for post-quantum use",
        },
        "kyber": {
            "algorithm": "CRYSTALS-Kyber-768",
            "public_key_hex": kyber_hex,
            "public_key_size_bytes": len(kyber_pub_bytes),
            "key_structure": (
                "Matrix A (public) + vector t = A·s + e where s is secret key and e is noise. "
                "Security relies on Module-LWE: given A and t, finding s requires solving "
                "a lattice problem — computationally infeasible classically and quantumly."
            ),
            "quantum_vulnerable": False,
            "quantum_security_bits": 184,
            "broken_by": "No known quantum algorithm — LWE has no exploitable periodic structure",
            "nist_status": "NIST FIPS 203 — finalized August 2024",
        },
        "comparison": {
            "size_ratio": f"{size_ratio}x (Kyber public key is {size_ratio}x larger)",
            "rsa_size_bytes": len(rsa_pub_der),
            "kyber_size_bytes": len(kyber_pub_bytes),
            "size_overhead_bytes": len(kyber_pub_bytes) - len(rsa_pub_der),
            "verdict": "Size tradeoff is acceptable — quantum safety is worth it",
        },
    })


@app.route("/api/mechanics/demo", methods=["GET"])
def mechanics_demo():
    refresh = request.args.get("refresh", "false").lower() == "true"
    
    if refresh or kyber_enc.public_key is None:
        demo_kyber = PQCEncryptor()
        demo_kyber.generate_keypair()
    else:
        demo_kyber = kyber_enc

    encap_res = demo_kyber.encapsulate()
    decap_res = demo_kyber.decapsulate(encap_res["ciphertext"])
    
    from cryptography.hazmat.primitives import serialization
    rsa_pub_bytes = rsa_enc.public_key.public_bytes(
        encoding=serialization.Encoding.DER,
        format=serialization.PublicFormat.SubjectPublicKeyInfo,
    )
    
    return jsonify({
        "rsa": {
            # These are textbook RSA primer numbers used to EXPLAIN the concept of
            # modulus factoring (NOT the actual production key used in ShopEasy).
            # ShopEasy uses DEMO_RSA_CONFIG (p, q) from shopeasy/src/app/api/pay/route.ts
            "textbook_example": True,
            "p": 7,
            "q": 11,
            "n": 77,
            "phi_n": 60,
            "e": 13,
            "d": 37,
            "public_key_hex": rsa_pub_bytes.hex(),
            "modulus_bits": 2048,
        },
        "kyber": {
            "public_key_hex": demo_kyber.public_key.hex(),
            "public_key_bytes": len(demo_kyber.public_key),
            "ciphertext_hex": encap_res["ciphertext"],
            "ciphertext_bytes": encap_res["ciphertext_size_bytes"],
            "shared_secret_hex": encap_res["shared_secret"],
            "decapsulated_secret_hex": decap_res["shared_secret"],
            "kem_valid": encap_res["shared_secret"] == decap_res["shared_secret"],
            "ring": "Z_3329[X] / (X^256 + 1)",
            "module_rank_k": 3,
        }
    })


@app.route("/api/benchmark", methods=["GET"])
def benchmark():
    n = int(request.args.get("n", 100))
    n = min(n, 1000)  # cap at 1000
    engine = BenchmarkEngine()
    return jsonify(engine.run(n))



@app.route("/api/scan", methods=["POST"])
def scan():
    algo = request.json.get("algorithm", "") if request.json else ""
    if not algo:
        return jsonify({"error": "algorithm field required"}), 400
    scanner = VulnerabilityScanner()
    return jsonify(scanner.scan(algo))


@app.route("/api/migrate", methods=["POST"])
def migrate():
    algo = request.json.get("algorithm", "") if request.json else ""
    if not algo:
        return jsonify({"error": "algorithm field required"}), 400
    wizard = MigrationWizard()
    plan = wizard.generate_plan(algo)
    return jsonify(plan)


@app.route("/api/report", methods=["POST"])
def export_report():
    algo = request.json.get("algorithm", "") if request.json else ""
    if not algo:
        return jsonify({"error": "algorithm field required"}), 400
    wizard = MigrationWizard()
    plan = wizard.generate_plan(algo)
    pdf_bytes = wizard.export_pdf(plan)
    return send_file(
        BytesIO(pdf_bytes),
        mimetype="application/pdf",
        as_attachment=True,
        download_name="QuantumShield_Migration_Report.pdf",
    )


# ─── Entry point ──────────────────────────────────────────────────────────────

if __name__ == "__main__":
    app.run(debug=True, port=5000)
