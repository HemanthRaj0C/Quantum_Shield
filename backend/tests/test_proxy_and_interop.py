"""The proxy, the pip package copy, and JavaScript <-> Python envelope compatibility."""

import json
import pathlib
import shutil
import subprocess
import sys
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

BACKEND = pathlib.Path(__file__).resolve().parents[1]
ROOT = BACKEND.parent
sys.path.insert(0, str(BACKEND))

import channel_crypto as cc  # noqa: E402
import proxy_server  # noqa: E402

PAYMENT = {"amount": 4499, "method": "card", "card_number": "4111 1111 1111 1111", "note": "₹ ünïcode"}


class Merchant(BaseHTTPRequestHandler):
    """Stands in for the shop."""

    received: list = []
    reply = (200, {"status": "SUCCESS", "order_id": "SE-TEST", "amount": 4499})

    def do_POST(self):
        Merchant.received.append(json.loads(self.rfile.read(int(self.headers["Content-Length"]))))
        code, body = Merchant.reply
        data = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args):
        pass


class Proxy(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), Merchant)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def setUp(self):
        proxy_server.UPSTREAM_URL = f"http://127.0.0.1:{self.server.server_port}"
        proxy_server.HARVEST_VAULT.clear()
        Merchant.received = []
        Merchant.reply = (200, {"status": "SUCCESS", "order_id": "SE-TEST", "amount": 4499})
        self.client = proxy_server.proxy_app.test_client()
        self.set_mode("KYBER_PQC")

    def set_mode(self, mode):
        self.assertEqual(self.client.post("/api/proxy/activate", json={"mode": mode}).status_code, 200)

    def pqc_envelope(self):
        return cc.seal(PAYMENT, self.client.get("/api/proxy/pubkey").get_json())

    def test_pqc_payment_is_opened_for_the_shop_and_kept_sealed_in_the_vault(self):
        res = self.client.post("/proxy/pay", json={"envelope": self.pqc_envelope()})
        self.assertEqual(res.status_code, 200)
        self.assertEqual(Merchant.received, [{"payment": PAYMENT}])
        record = self.client.get("/api/proxy/vault").get_json()["vault"][0]
        self.assertEqual(record["status"], "PROTECTED")
        self.assertNotIn("amount", record)
        self.assertNotIn(PAYMENT["card_number"], json.dumps(record))

    def test_classical_payment_is_forwarded_unchanged(self):
        self.set_mode("RSA_ONLY")
        key = cc.generate_toy_key()
        env = cc.seal(PAYMENT, {"mode": "classical", "rsa": {k: key[k] for k in ("kid", "n", "e")}})
        self.assertEqual(self.client.post("/proxy/pay", json={"envelope": env}).status_code, 200)
        self.assertEqual(Merchant.received, [{"envelope": env}])
        self.assertEqual(self.client.get("/api/proxy/vault").get_json()["vault"][0]["status"], "EXPOSED")

    def test_wrong_mode_is_refused(self):
        env = self.pqc_envelope()
        self.set_mode("RSA_ONLY")
        self.assertEqual(self.client.post("/proxy/pay", json={"envelope": env}).status_code, 409)
        self.assertEqual(Merchant.received, [])

    def test_shop_refusal_and_shop_down_are_reported_as_failures(self):
        Merchant.reply = (400, {"status": "FAILED", "error": "no"})
        self.assertEqual(self.client.post("/proxy/pay", json={"envelope": self.pqc_envelope()}).status_code, 502)
        proxy_server.UPSTREAM_URL = "http://127.0.0.1:1"
        self.assertEqual(self.client.post("/proxy/pay", json={"envelope": self.pqc_envelope()}).status_code, 502)

    def test_control_routes_refuse_other_machines_and_other_websites(self):
        remote = {"REMOTE_ADDR": "192.168.1.50"}
        self.assertEqual(self.client.get("/api/proxy/vault", environ_overrides=remote).status_code, 403)
        evil = {"Origin": "https://evil.example"}
        self.assertEqual(self.client.post("/api/proxy/vault/clear", headers=evil).status_code, 403)


class PackageCopy(unittest.TestCase):
    def test_pip_package_matches_the_backend_files(self):
        for name in ("channel_crypto.py", "proxy_server.py"):
            self.assertEqual((BACKEND / name).read_text(), (BACKEND / "quantumshield_proxy" / name).read_text(), name)

    def test_shop_and_dashboard_use_the_same_envelope_code(self):
        self.assertEqual((ROOT / "shopeasy/src/lib/envelope.ts").read_text(),
                         (ROOT / "frontend/src/lib/envelope.ts").read_text())


NODE_SCRIPT = """
import { seal, openClassical } from %s;
let input = "";
for await (const chunk of process.stdin) input += chunk;
const { payment, publicKeys, fromPython, privateKey } = JSON.parse(input);
console.log(JSON.stringify({
  sealed: publicKeys.map((key) => seal(payment, key)),
  opened: openClassical(fromPython, privateKey),
}));
"""


@unittest.skipUnless(shutil.which("node") and (ROOT / "shopeasy/node_modules").exists(), "needs node and npm install")
class Interop(unittest.TestCase):
    def test_browser_code_and_python_understand_each_other(self):
        rx = cc.Receiver()
        key = cc.generate_toy_key()
        public = {"mode": "classical", "rsa": {k: key[k] for k in ("kid", "n", "e")}}
        stdin = {"payment": PAYMENT, "publicKeys": [rx.public_key(m) for m in cc.MODES],
                 "fromPython": cc.seal(PAYMENT, public), "privateKey": {"n": key["n"], "d": key["d"]}}
        script = NODE_SCRIPT % json.dumps((ROOT / "shopeasy/src/lib/envelope.ts").as_uri())
        run = subprocess.run(["node", "--experimental-strip-types", "--input-type=module", "-e", script],
                             input=json.dumps(stdin), capture_output=True, text=True, timeout=60)
        self.assertEqual(run.returncode, 0, run.stderr)
        out = json.loads(run.stdout)
        self.assertEqual(out["opened"], PAYMENT)
        for envelope in out["sealed"]:
            cc.validate_envelope(envelope)
            self.assertEqual(rx.open(envelope), PAYMENT)


if __name__ == "__main__":
    unittest.main()
