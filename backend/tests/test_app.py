"""Run from backend/:  .venv/bin/python -m unittest discover -s tests -v"""

import json
import pathlib
import re
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))

from cryptography.exceptions import InvalidTag  # noqa: E402

import app as backend  # noqa: E402
import attack  # noqa: E402
import channel_crypto as cc  # noqa: E402
import shor  # noqa: E402
from sample_data import sample_payment  # noqa: E402

PAYMENT = {"amount": 4499, "method": "card", "card_number": "4111 1111 1111 1111", "cvv": "913"}


class Crypto(unittest.TestCase):
    def test_every_mode_round_trips(self):
        rx = cc.Receiver()
        for mode in cc.MODES:
            self.assertEqual(rx.open(cc.seal(PAYMENT, rx.public_key(mode))), PAYMENT)

    def test_card_data_is_not_visible_on_the_wire(self):
        rx = cc.Receiver()
        for mode in cc.MODES:
            wire = json.dumps(cc.seal(PAYMENT, rx.public_key(mode)))
            self.assertNotIn("card_number", wire)
            for secret in (PAYMENT["card_number"], PAYMENT["card_number"].encode().hex()):
                self.assertNotIn(secret, wire)

    def test_altered_ciphertext_is_rejected(self):
        rx = cc.Receiver()
        env = cc.seal(PAYMENT, rx.public_key("quantum_safe"))
        env["ciphertext"] = ("00" if env["ciphertext"][:2] != "00" else "11") + env["ciphertext"][2:]
        with self.assertRaises(InvalidTag):
            rx.open(env)

    def test_toy_keys_really_change_the_data(self):
        for _ in range(200):
            key = cc.generate_toy_key()
            self.assertGreaterEqual(sum(pow(m, key["e"], key["n"]) != m for m in range(16)), 10)


class Attack(unittest.TestCase):
    def setUp(self):
        self.rx = cc.Receiver()

    def test_shor_factors_every_toy_modulus(self):
        for n, (p, q) in cc.TOY_MODULI.items():
            result = shor.factor(n)
            self.assertTrue(result["success"], n)
            self.assertEqual(sorted([result["p"], result["q"]]), [p, q])

    def test_classical_payment_is_recovered_from_the_wire_alone(self):
        env = cc.seal(PAYMENT, self.rx.public_key("classical"))
        hex_dump = ("POST /x HTTP/1.1\r\n\r\n" + json.dumps(env)).encode().hex()
        self.assertEqual(attack.run_attack(attack.parse_wire(hex_dump))["recovered"], PAYMENT)

    def test_hybrid_and_pqc_hold(self):
        hybrid = attack.run_attack(cc.seal(PAYMENT, self.rx.public_key("hybrid")))
        self.assertTrue(hybrid["shor"]["success"])
        self.assertIsNone(hybrid["recovered"])
        pqc = attack.run_attack(cc.seal(PAYMENT, self.rx.public_key("quantum_safe")))
        self.assertIsNone(pqc["shor"])
        self.assertIsNone(pqc["recovered"])


class Api(unittest.TestCase):
    def setUp(self):
        self.client = backend.app.test_client()

    def pay(self, mode):
        public = self.client.get(f"/api/channel/key?mode={mode}").get_json()
        return self.client.post("/api/gateway/pay", json={"envelope": cc.seal(PAYMENT, public)})

    def test_payment_and_attack_over_http(self):
        paid = self.pay("classical").get_json()
        self.assertEqual(paid["amount"], 4499)
        result = self.client.post("/api/attack", json={"envelope": paid["wire"]}).get_json()
        self.assertEqual(result["recovered"], PAYMENT)
        c = result["circuit"]
        png = self.client.get(f"/api/attack/circuit?n={c['n']}&a={c['a']}")
        self.assertEqual(png.data[:4], b"\x89PNG")

    def test_bad_input_is_400_not_500(self):
        for method, url, kwargs in [
            ("get", "/api/benchmark?n=0", {}), ("get", "/api/benchmark?n=abc", {}),
            ("get", "/api/attack/circuit?n=-4&a=2", {}), ("get", "/api/channel/key?mode=x", {}),
            ("post", "/api/scan", {"json": {"algorithm": 5}}), ("post", "/api/scan", {"data": "x"}),
            ("post", "/api/report", {"json": {"algorithm": "<b>"}}),
            ("post", "/api/attack", {"json": {"hex": "zz"}}),
            ("post", "/api/attack", {"json": {"envelope": {"mode": "classical"}}}),
            ("post", "/api/gateway/pay", {"json": {"envelope": None}}),
        ]:
            response = getattr(self.client, method)(url, **kwargs)
            self.assertEqual(response.status_code, 400, url)

    def test_phone_session(self):
        sid = self.client.post("/api/session/create").get_json()["session_id"]
        self.client.post(f"/api/session/{sid}/mode", json={"mode": "quantum_safe"})
        public = self.client.get(f"/api/session/{sid}/key").get_json()
        first = self.client.post(f"/api/session/{sid}/pay", json={"envelope": cc.seal(PAYMENT, public)}).get_json()
        second = self.client.post(f"/api/session/{sid}/pay", json={"envelope": cc.seal(PAYMENT, public)}).get_json()
        self.assertNotEqual(first["session_tx_id"], second["session_tx_id"])
        self.assertEqual(len(self.client.get(f"/api/session/{sid}/live").get_json()["transactions"]), 2)
        self.assertEqual(self.client.get("/api/session/nope/live").status_code, 404)

    def test_scanner_never_calls_unknown_or_ecc_safe(self):
        for name, level in [("ECDSA-P256", "HIGH"), ("ECDH-P256", "HIGH"), ("CRYSTALS-Kyber-768", "LOW"),
                            ("FOO", "UNKNOWN")]:
            self.assertEqual(self.client.post("/api/scan", json={"algorithm": name}).get_json()["risk_level"], level)

    def test_sample_cards_pass_luhn(self):
        for _ in range(50):
            digits = [int(d) for d in re.sub(r"\D", "", sample_payment()["card_number"])][::-1]
            total = sum(sum(divmod(d * (2 if i % 2 else 1), 10)) for i, d in enumerate(digits))
            self.assertEqual((len(digits), total % 10), (16, 0))


if __name__ == "__main__":
    unittest.main()
