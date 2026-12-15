"""
QuantumShield Flask backend (the "lab"), on 127.0.0.1:5000.
The dashboard reaches it through the Next.js /api rewrite.

  GET  /api/health
  GET  /api/channel/key?mode=      public key for a mode
  POST /api/gateway/pay            {envelope} -> decrypted by the receiver
  POST /api/session/create         QR session for a phone
  GET  /api/session/<id>/key       public key for that session's mode
  POST /api/session/<id>/mode      {mode}
  POST /api/session/<id>/pay       {envelope}
  GET  /api/session/<id>/live
  GET  /api/sample-payment         random synthetic payment details
  POST /api/attack                 {envelope} or {hex}: real attack on a capture
  GET  /api/attack/circuit?n=&a=   PNG of the order-finding circuit
  GET  /api/keys/compare
  GET  /api/mechanics/demo
  GET  /api/benchmark?n=
  POST /api/scan | /api/migrate | /api/report   {algorithm}
"""

import json
import socket
import time
import uuid
from io import BytesIO

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives import serialization
from flask import Flask, abort, jsonify, request, send_file
from werkzeug.exceptions import HTTPException

import attack
import channel_crypto as cc
import shor
from benchmark_engine import BenchmarkEngine
from classical_encryptor import ClassicalEncryptor
from migration_wizard import MigrationWizard
from sample_data import sample_payment
from session_manager import session_manager
from vulnerability_scanner import VulnerabilityScanner

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 512 * 1024

receiver = cc.Receiver()
rsa_2048 = ClassicalEncryptor()
rsa_2048.generate_keypair()


@app.errorhandler(ValueError)
def bad_input(exc):
    return jsonify({"error": str(exc)}), 400


@app.errorhandler(InvalidTag)
def bad_tag(_exc):
    return jsonify({"error": "decryption failed: the data was altered or the key is wrong"}), 400


@app.errorhandler(HTTPException)
def http_error(exc):
    return jsonify({"error": exc.description}), exc.code


def body() -> dict:
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        raise ValueError("request body must be a JSON object")
    return data


def session_or_404(session_id: str) -> dict:
    session = session_manager.get_session(session_id)
    if session is None:
        abort(404, "unknown or expired session; reload the dashboard and scan the new QR code")
    return session


def receive(envelope) -> dict:
    """Decrypt a payment the way the bank would, and report what travelled on the wire."""
    started = time.perf_counter()
    payment = receiver.open(envelope)
    elapsed = (time.perf_counter() - started) * 1000
    if not isinstance(payment, dict) or not isinstance(payment.get("amount"), (int, float)) or payment["amount"] <= 0:
        raise ValueError("payment needs a positive amount")
    return {
        "status": "SUCCESS",
        "order_id": f"TXN-{uuid.uuid4().hex[:10].upper()}",
        "mode": envelope["mode"],
        "amount": payment["amount"],
        "method": payment.get("method"),
        "wire": envelope,
        "wire_bytes": len(json.dumps(envelope, separators=(",", ":"))),
        "decrypt_ms": round(elapsed, 3),
        "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
    }


@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "message": "QuantumShield backend running"})


@app.get("/api/system/ip")
def system_ip():
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("10.255.255.255", 1))  # no packet is sent for UDP connect
            return jsonify({"local_ip": s.getsockname()[0]})
    except OSError:
        return jsonify({"local_ip": "127.0.0.1"})


@app.get("/api/channel/key")
def channel_key():
    return jsonify(receiver.public_key(request.args.get("mode", "classical")))


@app.post("/api/gateway/pay")
def gateway_pay():
    return jsonify(receive(body().get("envelope")))


@app.post("/api/session/create")
def session_create():
    return jsonify(session_manager.create_session())


@app.get("/api/session/<session_id>/key")
def session_key(session_id):
    return jsonify(receiver.public_key(session_or_404(session_id)["mode"]))


@app.post("/api/session/<session_id>/mode")
def session_set_mode(session_id):
    session = session_or_404(session_id)
    session_manager.set_mode(session, body().get("mode"))
    return jsonify({"session_id": session_id, "mode": session["mode"]})


@app.post("/api/session/<session_id>/pay")
def session_pay(session_id):
    session = session_or_404(session_id)
    envelope = body().get("envelope")
    if not isinstance(envelope, dict) or envelope.get("mode") != session["mode"]:
        abort(409, "the protection mode changed on the laptop; try again")
    return jsonify(session_manager.add_transaction(session, receive(envelope)))


@app.get("/api/session/<session_id>/live")
def session_live(session_id):
    return jsonify(session_or_404(session_id))


@app.get("/api/sample-payment")
def sample():
    return jsonify(sample_payment())


@app.post("/api/attack")
def run_attack():
    data = body()
    envelope = attack.parse_wire(data["hex"]) if "hex" in data else data.get("envelope")
    return jsonify(attack.run_attack(envelope))


@app.get("/api/attack/circuit")
def attack_circuit():
    png = shor.circuit_png(int(request.args.get("n", "")), int(request.args.get("a", "")))
    return send_file(BytesIO(png), mimetype="image/png")


def rsa_public_der() -> bytes:
    return rsa_2048.public_key.public_bytes(serialization.Encoding.DER,
                                            serialization.PublicFormat.SubjectPublicKeyInfo)


@app.get("/api/keys/compare")
def keys_compare():
    rsa_key, kem_key = rsa_public_der(), receiver.kem_public
    ratio = round(len(kem_key) / len(rsa_key), 1)
    return jsonify({
        "rsa": {
            "algorithm": "RSA-2048", "public_key_hex": rsa_key.hex(), "public_key_size_bytes": len(rsa_key),
            "key_size_bits": 2048, "quantum_vulnerable": True,
            "key_structure": "Modulus N = p x q and public exponent e. Security relies on factoring being hard.",
            "broken_by": "Shor's algorithm, on a large fault-tolerant quantum computer that does not exist yet",
            "nist_status": "Deprecated after 2030, disallowed after 2035 (NIST IR 8547)",
        },
        "kyber": {
            "algorithm": "ML-KEM-768", "public_key_hex": kem_key.hex(), "public_key_size_bytes": len(kem_key),
            "quantum_vulnerable": False, "nist_category": 3,
            "key_structure": "A seed for matrix A and the vector t = A·s + e. Security relies on Module-LWE.",
            "broken_by": "No practical attack is known",
            "nist_status": "NIST FIPS 203, finalised August 2024",
        },
        "comparison": {
            "size_ratio": f"ML-KEM-768 public key is {ratio}x larger", "rsa_size_bytes": len(rsa_key),
            "kyber_size_bytes": len(kem_key), "size_overhead_bytes": len(kem_key) - len(rsa_key),
        },
    })


@app.get("/api/mechanics/demo")
def mechanics_demo():
    """A fresh worked example on every call: a tiny RSA key and a real ML-KEM exchange."""
    key = cc.generate_toy_key()
    p, q = cc.TOY_MODULI[key["n"]]
    public = receiver.public_key("quantum_safe")["kem"]["public_key"]
    with cc.oqs.KeyEncapsulation(cc.KEM_ALGORITHM) as kem:
        ciphertext, shared = kem.encap_secret(bytes.fromhex(public))
    with cc.oqs.KeyEncapsulation(cc.KEM_ALGORITHM, secret_key=receiver._kem_secret) as kem:
        recovered = kem.decap_secret(ciphertext)
    return jsonify({
        "rsa": {"p": p, "q": q, "n": key["n"], "phi_n": (p - 1) * (q - 1), "e": key["e"], "d": key["d"],
                "modulus_bits": key["n"].bit_length()},
        "kyber": {"public_key_hex": public, "public_key_bytes": len(public) // 2,
                  "ciphertext_hex": ciphertext.hex(), "ciphertext_bytes": len(ciphertext),
                  "shared_secret_hex": shared.hex(), "decapsulated_secret_hex": recovered.hex(),
                  "kem_valid": shared == recovered, "ring": "Z_3329[X] / (X^256 + 1)", "module_rank_k": 3},
    })


@app.get("/api/benchmark")
def benchmark():
    n = int(request.args.get("n", "100"))
    if not 1 <= n <= 1000:
        raise ValueError("n must be between 1 and 1000")
    return jsonify(BenchmarkEngine().run(n))


def algorithm_field() -> str:
    algo = body().get("algorithm")
    if not isinstance(algo, str) or not 0 < len(algo) <= 40 or not all(c.isalnum() or c in " -+_./" for c in algo):
        raise ValueError("algorithm must be a short name such as RSA-2048")
    return algo


@app.post("/api/scan")
def scan():
    return jsonify(VulnerabilityScanner().scan(algorithm_field()))


@app.post("/api/migrate")
def migrate():
    return jsonify(MigrationWizard().generate_plan(algorithm_field()))


@app.post("/api/report")
def export_report():
    wizard = MigrationWizard()
    pdf = wizard.export_pdf(wizard.generate_plan(algorithm_field()))
    return send_file(BytesIO(pdf), mimetype="application/pdf", as_attachment=True,
                     download_name="QuantumShield_Migration_Report.pdf")


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
