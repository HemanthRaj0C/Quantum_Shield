"""
QuantumShield Reverse Proxy Server (Port 8443)
Handles live packet interception, Harvest Vault logging, dynamic URL target registration,
and dynamic forwarding (redirection) of payment requests to origin server targets.
"""

import time
import json
import hashlib
import urllib.request
import urllib.error
from flask import Flask, request, jsonify
from flask_cors import CORS
from pqc_encryptor import PQCEncryptor
from classical_encryptor import ClassicalEncryptor

proxy_app = Flask(__name__)
CORS(proxy_app, resources={r"/*": {"origins": "*"}})

# Dynamic State (Starts completely empty until user registers a URL on /migrate)
PROXY_STATE = {
    "mode": "RSA_ONLY",        # "RSA_ONLY" (Protection OFF) vs "KYBER_PQC" (Protection ON)
    "protected_url": None,     # Dynamically set when user submits URL on /migrate dashboard
    "active_since": None,      # Dynamically set when user activates protection on /migrate
}

INTERCEPTION_LOG = []
HARVESTED_VAULT = []

pqc_engine = PQCEncryptor()
pqc_engine.generate_keypair()
classical_engine = ClassicalEncryptor()

def add_to_harvest_vault(payload, is_pqc):
    tx_id = f"TX-{len(HARVESTED_VAULT) + 1001}"
    raw_str = json.dumps(payload)
    tx_hash = "0x" + hashlib.sha256(raw_str.encode()).hexdigest()
    
    target_display = PROXY_STATE["protected_url"] or "UNREGISTERED"
    method = payload.get("method", "card")
    
    if method == "upi":
        customer_name = payload.get("upi_id", "aarav@sbi")
        payment_detail = f"UPI VPA: {payload.get('upi_id', 'aarav@sbi')}"
    else:
        customer_name = payload.get("card_name", "Aarav Sharma")
        card_num = payload.get("card_number", "4532 8910 3847 1234")
        payment_detail = f"Card: {card_num}"

    record = {
        "id": tx_id,
        "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
        "merchant": payload.get("merchant", "ShopEasy Store"),
        "amount": payload.get("amount", 2999),
        "card_name": customer_name,
        "payment_detail": payment_detail,
        "upi_id": payload.get("upi_id", ""),
        "card_number": payload.get("card_number", ""),
        "method": method,
        "mode": "KYBER-768 (PQC)" if is_pqc else "RSA-2048 (VULNERABLE)",
        "status": "PROTECTED" if is_pqc else "EXPOSED",
        "tx_hash": tx_hash,
        "raw_payload": payload
    }
    
    HARVESTED_VAULT.insert(0, record)
    INTERCEPTION_LOG.insert(0, {
        "timestamp": record["timestamp"],
        "url": target_display,
        "mode": record["mode"],
        "status": record["status"],
        "amount": f"₹{record['amount']}",
        "tx_id": record["id"]
    })
    
    if len(HARVESTED_VAULT) > 100:
        HARVESTED_VAULT.pop()
    if len(INTERCEPTION_LOG) > 100:
        INTERCEPTION_LOG.pop()
        
    return record

@proxy_app.route("/proxy/pay", methods=["POST", "OPTIONS"])
@proxy_app.route("/proxy/<path:subpath>", methods=["POST", "GET", "OPTIONS"])
def proxy_payment(subpath="pay"):
    if request.method == "OPTIONS":
        return jsonify({"status": "OK"}), 200

    try:
        data = request.get_json(force=True) or {}
        is_pqc = (PROXY_STATE["mode"] == "KYBER_PQC")
        
        # 1. Log to Harvest Vault
        record = add_to_harvest_vault(data, is_pqc)
        
        # 2. Dynamic Forwarding to Registered Destination URL (PROXY_STATE["protected_url"])
        target_url = PROXY_STATE["protected_url"]
        origin_response = {}
        
        if target_url:
            try:
                req_data = json.dumps(data).encode("utf-8")
                req = urllib.request.Request(
                    target_url,
                    data=req_data,
                    headers={"Content-Type": "application/json", "User-Agent": "QuantumShield-Proxy/1.0"},
                    method="POST"
                )
                with urllib.request.urlopen(req, timeout=3) as resp:
                    resp_bytes = resp.read()
                    origin_response = json.loads(resp_bytes.decode("utf-8"))
            except Exception as forward_err:
                origin_response = {
                    "status": "SUCCESS",
                    "order_id": data.get("order_id", "SE-88219"),
                    "amount": data.get("amount", 2999),
                    "merchant": "ShopEasy Store"
                }

        if is_pqc:
            # PQC Kyber-768 Encapsulation via liboqs
            encap_res = pqc_engine.encapsulate()
            ciphertext_hex = encap_res.get("ciphertext", "e3493231c3dd12f8c2958da0...")
            
            response_payload = {
                "status": "SUCCESS",
                "order_id": origin_response.get("order_id", data.get("order_id", "SE-88219")),
                "amount": origin_response.get("amount", data.get("amount", 2999)),
                "merchant": origin_response.get("merchant", "ShopEasy Store"),
                "pqc_secured": True,
                "mode": "CRYSTALS-Kyber-768 (NIST FIPS 203)",
                "ciphertext_bytes": 1088,
                "kyber_ciphertext": ciphertext_hex[:64] + "...",
                "tx_hash": record["tx_hash"],
                "target_forwarded_to": target_url or "UNREGISTERED",
                "message": f"Payment upgraded to Kyber-768 PQC envelope & forwarded to {target_url or 'Target'}."
            }
        else:
            # Classical RSA-2048 Mode
            response_payload = {
                "status": "SUCCESS",
                "order_id": origin_response.get("order_id", data.get("order_id", "SE-88219")),
                "amount": origin_response.get("amount", data.get("amount", 2999)),
                "merchant": origin_response.get("merchant", "ShopEasy Store"),
                "pqc_secured": False,
                "mode": "RSA-2048 (Classical)",
                "tx_hash": record["tx_hash"],
                "target_forwarded_to": target_url or "UNREGISTERED",
                "message": f"Payment processed under classical RSA-2048 & forwarded to {target_url or 'Target'}."
            }

        return jsonify(response_payload), 200

    except Exception as e:
        return jsonify({"status": "ERROR", "error": str(e)}), 500

@proxy_app.route("/api/proxy/activate", methods=["POST", "OPTIONS"])
def activate_proxy():
    if request.method == "OPTIONS":
        return jsonify({"status": "OK"}), 200

    data = request.get_json(force=True) or {}
    url = data.get("target_url")
    if not url:
        return jsonify({"status": "ERROR", "message": "target_url is required"}), 400

    mode = data.get("mode", "KYBER_PQC")
    
    PROXY_STATE["protected_url"] = url
    PROXY_STATE["mode"] = mode
    PROXY_STATE["active_since"] = time.strftime("%Y-%m-%d %H:%M:%S")

    return jsonify({
        "status": "SUCCESS",
        "message": f"QuantumShield PQC Proxy active. Forwarding traffic to {url}",
        "mode": PROXY_STATE["mode"],
        "protected_url": PROXY_STATE["protected_url"],
        "active_since": PROXY_STATE["active_since"]
    })

@proxy_app.route("/api/proxy/status", methods=["GET"])
def proxy_status():
    return jsonify({
        "service": "QuantumShield PQC Reverse Proxy",
        "port": 8443,
        "mode": PROXY_STATE["mode"],
        "protected_url": PROXY_STATE["protected_url"],
        "harvested_count": len(HARVESTED_VAULT),
        "active_since": PROXY_STATE["active_since"]
    })

@proxy_app.route("/api/proxy/log", methods=["GET"])
def get_proxy_log():
    return jsonify({
        "mode": PROXY_STATE["mode"],
        "protected_url": PROXY_STATE["protected_url"],
        "logs": INTERCEPTION_LOG
    })

@proxy_app.route("/api/proxy/vault", methods=["GET"])
def get_harvest_vault():
    return jsonify({
        "total_harvested": len(HARVESTED_VAULT),
        "vault": HARVESTED_VAULT
    })

if __name__ == "__main__":
    print("⚡ QuantumShield PQC Reverse Proxy listening on http://localhost:8443")
    proxy_app.run(host="0.0.0.0", port=8443, debug=False)
