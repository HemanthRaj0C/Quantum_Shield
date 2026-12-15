"""
QuantumShield proxy on port 8443, between the shop's checkout and the shop.

RSA_ONLY:  forwards the browser's envelope untouched; the merchant holds the RSA key.
KYBER_PQC: the browser seals to this proxy's ML-KEM-768 key; the proxy opens it and
           hands the payment to the merchant.

Either way the vault keeps only what an eavesdropper sees on the wire.
Control routes (mode, vault) answer only to this machine.
"""

import hashlib
import json
import os
import threading
import time
import urllib.error
import urllib.request

from cryptography.exceptions import InvalidTag
from flask import Flask, abort, jsonify, request
from flask_cors import CORS
from werkzeug.exceptions import HTTPException

try:
    from . import channel_crypto as cc  # installed package
except ImportError:
    import channel_crypto as cc  # run from backend/

UPSTREAM_URL = os.environ.get("UPSTREAM_URL", "http://localhost:3001").rstrip("/")
PORT = int(os.environ.get("PROXY_PORT", "8443"))
DASHBOARD_ORIGINS = os.environ.get("DASHBOARD_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")
MODES = ("RSA_ONLY", "KYBER_PQC")
ADMIN_PATHS = ("/api/proxy/activate", "/api/proxy/vault", "/api/proxy/vault/clear", "/api/proxy/log")

proxy_app = Flask(__name__)
proxy_app.config["MAX_CONTENT_LENGTH"] = 64 * 1024
CORS(proxy_app, resources={
    r"/proxy/pay": {"origins": "*"},
    r"/api/proxy/(pubkey|status)": {"origins": "*"},
    r"/api/proxy/(activate|vault.*|log)": {"origins": DASHBOARD_ORIGINS},
})

_initial = os.environ.get("PROXY_MODE") or (
    "KYBER_PQC" if os.environ.get("PQC_ENABLED", "false").lower() == "true" else "RSA_ONLY")
PROXY_STATE = {"mode": _initial, "active_since": time.strftime("%Y-%m-%d %H:%M:%S")}
HARVEST_VAULT: list[dict] = []
_vault_lock = threading.Lock()
_counter = 1000
receiver = cc.Receiver()


@proxy_app.before_request
def guard_admin_routes():
    if request.path in ADMIN_PATHS and request.method != "OPTIONS":
        origin = request.headers.get("Origin")
        if request.remote_addr not in ("127.0.0.1", "::1") or (origin and origin not in DASHBOARD_ORIGINS):
            abort(403, "control routes answer only to the dashboard on this machine")


@proxy_app.errorhandler(ValueError)
def bad_input(exc):
    return jsonify({"error": str(exc)}), 400


@proxy_app.errorhandler(InvalidTag)
def bad_tag(_exc):
    return jsonify({"error": "decryption failed: the data was altered or the key is wrong"}), 400


@proxy_app.errorhandler(HTTPException)
def http_error(exc):
    return jsonify({"error": exc.description}), exc.code


def harvest(envelope: dict) -> dict:
    """Keep what was on the wire, and nothing the attacker could not see."""
    global _counter
    wire = json.dumps(envelope, separators=(",", ":"))
    exposed = envelope["mode"] == "classical"
    with _vault_lock:
        _counter += 1
        record = {
            "id": f"TX-{_counter}",
            "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
            "mode": "Toy RSA" if exposed else "ML-KEM-768",
            "status": "EXPOSED" if exposed else "PROTECTED",
            "delivered": False,
            "tx_hash": "0x" + hashlib.sha256(wire.encode()).hexdigest(),
            "wire_bytes": len(wire),
            "wire": envelope,
        }
        HARVEST_VAULT.insert(0, record)
        del HARVEST_VAULT[100:]
    return record


def send_to_merchant(message: dict) -> dict:
    """A payment succeeds only if the merchant says so."""
    req = urllib.request.Request(f"{UPSTREAM_URL}/api/pay", data=json.dumps(message).encode(),
                                 headers={"Content-Type": "application/json"}, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            answer = json.loads(resp.read())
    except urllib.error.HTTPError as exc:
        abort(502, f"the merchant rejected the payment (HTTP {exc.code})")
    except (OSError, ValueError):
        abort(502, "the merchant is unreachable; the payment was not made")
    if answer.get("status") != "SUCCESS" or not answer.get("order_id"):
        abort(502, "the merchant did not confirm the payment")
    return answer


@proxy_app.post("/proxy/pay")
def proxy_payment():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        raise ValueError("request body must be a JSON object")
    envelope = cc.validate_envelope(data.get("envelope"))
    protected = PROXY_STATE["mode"] == "KYBER_PQC"
    if envelope["mode"] != ("quantum_safe" if protected else "classical"):
        abort(409, "the protection mode changed; try the payment again")
    record = harvest(envelope)
    message = {"payment": receiver.open(envelope)} if protected else {"envelope": envelope}
    answer = send_to_merchant(message)
    record["delivered"] = True
    return jsonify({**answer, "mode": record["mode"], "pqc_secured": protected,
                    "tx_hash": record["tx_hash"], "wire_bytes": record["wire_bytes"]})


@proxy_app.get("/api/proxy/pubkey")
def public_key():
    return jsonify(receiver.public_key("quantum_safe"))


@proxy_app.get("/api/proxy/status")
def status():
    return jsonify({"service": "QuantumShield proxy", "port": PORT, "mode": PROXY_STATE["mode"],
                    "pqc_active": PROXY_STATE["mode"] == "KYBER_PQC", "harvested_count": len(HARVEST_VAULT),
                    "active_since": PROXY_STATE["active_since"], "upstream": UPSTREAM_URL})


@proxy_app.post("/api/proxy/activate")
def activate():
    data = request.get_json(silent=True) or {}
    mode = data.get("mode") if isinstance(data, dict) else None
    if mode not in MODES:
        raise ValueError("mode must be RSA_ONLY or KYBER_PQC")
    PROXY_STATE.update(mode=mode, active_since=time.strftime("%Y-%m-%d %H:%M:%S"))
    return jsonify({"status": "SUCCESS", "mode": mode, "active_since": PROXY_STATE["active_since"]})


@proxy_app.get("/api/proxy/vault")
def vault():
    return jsonify({"total_harvested": len(HARVEST_VAULT), "vault": HARVEST_VAULT})


@proxy_app.post("/api/proxy/vault/clear")
def clear_vault():
    with _vault_lock:
        HARVEST_VAULT.clear()
    return jsonify({"status": "CLEARED"})


if __name__ == "__main__":
    print(f"QuantumShield proxy on port {PORT}, mode {PROXY_STATE['mode']}, forwarding to {UPSTREAM_URL}")
    proxy_app.run(host="0.0.0.0", port=PORT, debug=False)
