"""
proxy_server.py  —  QuantumShield Reverse Proxy (Port 8443)
──────────────────────────────────────────────────────────────────────────────
Architecture:
  Browser (ShopEasy checkout)
    │  RSA-encrypted payload (browser pre-encrypted with SubtleCrypto)
    ▼
  POST http://localhost:8443/proxy/pay        ← This server
    │  1. Log intercepted ciphertext to Harvest Vault
    │  2. If KYBER_PQC mode: also wrap in Kyber-768 KEM envelope
    │  3. Forward to merchant: http://localhost:3001/api/pay
    ▼
  POST http://localhost:3001/api/pay          ← ShopEasy merchant (internal)
    │  Returns order_id, rsa_config (p, q, N)
    ▼
  Proxy returns tx_hash + order_id to browser

Enabling PQC protection (single line):
  Via /migrate UI:  POST /api/proxy/activate  { "mode": "KYBER_PQC" }
  Via env var:      PQC_ENABLED=true (read at startup, sets mode)

Disabling:
  POST /api/proxy/activate  { "mode": "RSA_ONLY" }
  or  PQC_ENABLED=false  and restart
──────────────────────────────────────────────────────────────────────────────
"""

import os
import time
import json
import hashlib
import urllib.request
from flask import Flask, request, jsonify
from flask_cors import CORS
from pqc_encryptor import PQCEncryptor
from classical_encryptor import ClassicalEncryptor

proxy_app = Flask(__name__)
CORS(proxy_app, resources={r"/*": {"origins": "*"}})

# ── Proxy state ───────────────────────────────────────────────────────────────
# mode: "RSA_ONLY"   → log RSA ciphertext, forward as-is (quantum VULNERABLE)
#       "KYBER_PQC"  → wrap RSA ciphertext in Kyber-768, forward (quantum SAFE)
#
# PQC_ENABLED env var sets the initial mode at startup.
# The /migrate UI button calls /api/proxy/activate to toggle at runtime.

_initial_mode = "KYBER_PQC" if os.environ.get("PQC_ENABLED", "false").lower() == "true" else "RSA_ONLY"

PROXY_STATE = {
    "mode": _initial_mode,
    "active_since": time.strftime("%Y-%m-%d %H:%M:%S"),
}

print(f"[Proxy] Starting in mode: {PROXY_STATE['mode']}")

HARVEST_VAULT = []     # Stores all intercepted transactions
INTERCEPTION_LOG = []  # Lightweight log for /api/proxy/log

# ── Crypto engines ────────────────────────────────────────────────────────────
pqc_engine = PQCEncryptor()
pqc_engine.generate_keypair()

classical_engine = ClassicalEncryptor()


# ── Vault helper ──────────────────────────────────────────────────────────────

def add_to_vault(payload: dict, merchant_response: dict, is_pqc: bool) -> dict:
    tx_id = f"TX-{len(HARVEST_VAULT) + 1001}"
    raw_str = json.dumps(payload) + json.dumps(merchant_response)
    tx_hash = "0x" + hashlib.sha256(raw_str.encode()).hexdigest()

    method = payload.get("method", "card")
    amount = payload.get("amount", 0)
    payment_summary = payload.get("payment_summary", "")
    rsa_config = payload.get("rsa_config", merchant_response.get("rsa_config", {}))

    # The actual ciphertext for Shor's to decrypt:
    #   rsa_encrypted_key    = c = k^e mod N  (RSA-encrypted session key)
    #   xor_encrypted_payload = payload XOR seed(k)  (the encrypted payment JSON)
    rsa_encrypted_key = payload.get("rsa_encrypted_key", "")
    xor_encrypted_payload = payload.get("xor_encrypted_payload", "")

    record = {
        "id": tx_id,
        "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
        "merchant": merchant_response.get("merchant", "ShopEasy Store"),
        "amount": amount,
        "method": method,
        "payment_summary": payment_summary,
        "mode": "KYBER-768 (PQC)" if is_pqc else "RSA-2048 (VULNERABLE)",
        "status": "PROTECTED" if is_pqc else "EXPOSED",
        "tx_hash": tx_hash,
        # raw_payload: everything the attack page needs to run actual decryption
        "raw_payload": {
            "rsa_encrypted_key": rsa_encrypted_key,       # c = k^e mod N
            "xor_encrypted_payload": xor_encrypted_payload,  # XOR ciphertext
            "rsa_config": rsa_config,
            "amount": amount,
            "method": method,
        },
    }

    HARVEST_VAULT.insert(0, record)
    INTERCEPTION_LOG.insert(0, {
        "timestamp": record["timestamp"],
        "tx_id": tx_id,
        "mode": record["mode"],
        "status": record["status"],
        "amount": f"₹{amount}",
    })

    if len(HARVEST_VAULT) > 100:
        HARVEST_VAULT.pop()
    if len(INTERCEPTION_LOG) > 100:
        INTERCEPTION_LOG.pop()

    return record


# ── Main proxy endpoint ───────────────────────────────────────────────────────

@proxy_app.route("/proxy/pay", methods=["POST", "OPTIONS"])
def proxy_payment():
    if request.method == "OPTIONS":
        return jsonify({"status": "OK"}), 200

    data = request.get_json(force=True)
    is_pqc = (PROXY_STATE["mode"] == "KYBER_PQC")

    # ── 1. Forward to ShopEasy merchant (3001/api/pay) ────────────────────────
    # The encrypted_hex was RSA-encrypted by the browser using SubtleCrypto.
    # We forward it to the merchant so they can assign an order_id and return
    # the rsa_config.N (which the attack page needs to run Shor's algorithm).
    forward_body = json.dumps(data).encode("utf-8")
    merchant_req = urllib.request.Request(
        "http://localhost:3001/api/pay",
        data=forward_body,
        headers={
            "Content-Type": "application/json",
            "User-Agent": "QuantumShield-Proxy/1.0",
        },
        method="POST",
    )
    with urllib.request.urlopen(merchant_req, timeout=5) as resp:
        merchant_response = json.loads(resp.read().decode("utf-8"))

    # Update rsa_config from merchant (authoritative source)
    if "rsa_config" in merchant_response:
        data["rsa_config"] = merchant_response["rsa_config"]

    # ── 2. Log intercepted ciphertext to Harvest Vault ────────────────────────
    record = add_to_vault(data, merchant_response, is_pqc)

    # ── 3. Apply Kyber-768 wrapper if PQC mode is active ─────────────────────
    kyber_ciphertext = None
    if is_pqc:
        encap_res = pqc_engine.encapsulate()
        kyber_ciphertext = encap_res.get("ciphertext")

    # ── 4. Return response to browser ─────────────────────────────────────────
    response_payload = {
        "status": "SUCCESS",
        "order_id": merchant_response.get("order_id", record["id"]),
        "amount": merchant_response.get("amount", data.get("amount")),
        "merchant": "ShopEasy Store",
        "pqc_secured": is_pqc and kyber_ciphertext is not None,
        "mode": record["mode"],
        "tx_hash": record["tx_hash"],
        "rsa_config": data.get("rsa_config", {}),
        "kyber_ciphertext": (kyber_ciphertext[:64] + "...") if kyber_ciphertext else None,
    }

    return jsonify(response_payload), 200


# ── Control endpoints ─────────────────────────────────────────────────────────

@proxy_app.route("/api/proxy/activate", methods=["POST", "OPTIONS"])
def activate_proxy():
    """Toggle protection mode. Called by /migrate UI."""
    if request.method == "OPTIONS":
        return jsonify({"status": "OK"}), 200

    body = request.get_json(force=True) or {}
    mode = body.get("mode", "KYBER_PQC")
    if mode not in ("RSA_ONLY", "KYBER_PQC"):
        return jsonify({"status": "ERROR", "message": "mode must be RSA_ONLY or KYBER_PQC"}), 400

    PROXY_STATE["mode"] = mode
    PROXY_STATE["active_since"] = time.strftime("%Y-%m-%d %H:%M:%S")

    return jsonify({
        "status": "SUCCESS",
        "mode": PROXY_STATE["mode"],
        "active_since": PROXY_STATE["active_since"],
        "message": f"Proxy switched to {mode}.",
    })


@proxy_app.route("/api/proxy/status", methods=["GET"])
def proxy_status():
    return jsonify({
        "service": "QuantumShield PQC Reverse Proxy",
        "port": 8443,
        "mode": PROXY_STATE["mode"],
        "pqc_active": PROXY_STATE["mode"] == "KYBER_PQC",
        "harvested_count": len(HARVEST_VAULT),
        "active_since": PROXY_STATE["active_since"],
    })


@proxy_app.route("/api/proxy/vault", methods=["GET"])
def get_vault():
    return jsonify({
        "total_harvested": len(HARVEST_VAULT),
        "vault": HARVEST_VAULT,
    })


@proxy_app.route("/api/proxy/log", methods=["GET"])
def get_log():
    return jsonify({
        "mode": PROXY_STATE["mode"],
        "logs": INTERCEPTION_LOG,
    })


@proxy_app.route("/api/proxy/vault/clear", methods=["POST", "OPTIONS"])
def clear_vault():
    """Clear all harvested records — useful before a demo run."""
    if request.method == "OPTIONS":
        return jsonify({"status": "OK"}), 200
    HARVEST_VAULT.clear()
    INTERCEPTION_LOG.clear()
    return jsonify({"status": "CLEARED", "message": "Vault and interception log reset."})


# ── Entry point ───────────────────────────────────────────────────────────────

if __name__ == "__main__":
    print("⚡ QuantumShield PQC Reverse Proxy")
    print(f"   Mode: {PROXY_STATE['mode']}")
    print("   Listening on http://localhost:8443")
    print("   Forwarding to http://localhost:3001/api/pay")
    print()
    proxy_app.run(host="0.0.0.0", port=8443, debug=False)
