# QuantumShield — known issues and "make it real" checklist

Audit date: 2026-12-08, commit `cd7338e`. All four services were run and driven in a browser.
No product code was changed. Line numbers refer to that commit; re-check them before editing.

## How to run (four terminals, from the project root)

```bash
cd backend && .venv/bin/python app.py             # API, 5000
cd backend && .venv/bin/python proxy_server.py    # proxy, 8443 (missing from the older docs)
cd frontend && npm run dev                        # UI, 3000
cd shopeasy && npm run dev -- --port 3001         # store, 3001
```

## 1. Fix first

- [ ] Kyber mode leaks the whole payload: it is XORed with the repeated 32-byte shared secret, and the start of the JSON is predictable. Card number and CVV were recovered from the wire bytes. Use AES-GCM with a key derived from the secret. (`shopeasy/src/app/checkout/page.tsx:83-84`, `backend/proxy_server.py:79-84`, `npm-proxy/bin/cli.js`, `backend/quantumshield_proxy/proxy_server.py`)
- [ ] RSA mode sends the primes `p` and `q` in the request. The payload key is effectively 8 bits, and about 1 payment in 256 goes out as plain text.
- [ ] Migration Hub shows `ECDSA-P256` and `ECDH-P256` as green "Quantum Safe". They are not in the scanner table.
- [ ] `CRYSTALS-Kyber-768` is "UNKNOWN" to the scanner, and its PDF says "Immediate migration advised".

## 2. Visible during a demo

- [ ] `/live` does not exist; three home page links, including the main button, give 404.
- [ ] Phone QR: Pay does nothing when the LAN IP is not in `allowedDevOrigins` (`frontend/next.config.ts`). The production build works.
- [ ] Laptop shows only the first phone payment (`session_tx_id` is never set by the backend).
- [ ] Benchmarks page shows `RSA: B (Kyber is NaN× larger)` and `( runs)`.
- [ ] Benchmark chart mixes milliseconds and security bits on one axis.
- [ ] Gateway always says `p = 3, q = 5`, labels every packet "294 Bytes", never reveals card or CVV.
- [ ] ShopEasy receipt always says "Headphones".
- [ ] `/attack` labels the transaction hash as "RSA Ciphertext Hex".

## 3. Claims an examiner can challenge

- [ ] "Kyber wins on all metrics" is hardcoded. Encapsulation was usually slower than RSA encryption.
- [ ] "40× faster" is fixed text; measured about 80× to 900×.
- [ ] Verify "184 bits quantum security" against the Kyber spec (recalled value is about 165, not verified).
- [ ] "Zero code change" is not true: ShopEasy's checkout does the Kyber step itself.
- [ ] "Hybrid mode" does not combine the two secrets, and no AES is used anywhere.

## 4. Robustness and security

- [ ] Kyber payment reports SUCCESS when the shop is offline.
- [ ] Vault read/wipe and mode switch on port 8443 need no authentication.
- [ ] `debug=True` in Flask; error pages reach the LAN through port 3000.
- [ ] Bad input gives HTTP 500 (`benchmark?n=0`, `n=abc`, `attack/rsa?n=-4`, non-string algorithm, markup in report).
- [ ] `npm audit` reports a critical advisory for the Next.js version.
- [ ] 16 lint errors; no test suite.
- [ ] QR image comes from an outside website (`qrcode.react` is installed but unused).

## 5. Documents that do not match the code

- `STATUS_REPORT.md` overstates what works.
- Migration Hub tabs differ from the plan; the 5-step roadmap is only in the PDF.
- Live transaction counter and "cost of this attack" card were never built.

## 6. Make it real: Shor's simulation

Measured on this machine (single runs; prototype in `prototypes/shor_iter.py`):

| N | Textbook circuit | One recycled counting qubit |
|---|---|---|
| 15 | 0.5 s | 0.8 s |
| 77 | 1.4 s | 0.6 s |
| 143 | over 150 s | 3.7 s |
| 323 | over 150 s | 22 s |
| 899 | too wide | no result in 150 s |

Use N=143 for a live demo (encrypt the AES key 4 bits at a time) or N=323 (a byte at a time).
Do not use N=15: with e=65537 the ciphertext equals the plaintext. N=256027 is out of reach.
The prototype builds the multiplication gates as matrices; say so if asked.

Run: `backend/.venv/bin/python docs/phase2/prototypes/shor_iter.py 143`

### Core logic

- [ ] `backend/quantum_simulator.py:38-62` — sleep + trial division → real Shor's; report `a`, `r`, qubits, attempts, time.
- [ ] `backend/quantum_simulator.py:236-295` — always draws N=15 → draw the circuit that ran (`app.py:383` ignores `?n=`).
- [ ] `shopeasy/src/app/api/pay/route.ts:19-25, 44-50, 77-83` — generate a small key; send only `N` and `e`.
- [ ] `shopeasy/src/app/checkout/page.tsx:35-57` — AES-GCM payload, AES key RSA-encrypted in chunks.
- [ ] `backend/app.py:308-329` — take `e` from the packet; recover the AES key, then decrypt.
- [ ] `backend/app.py:113-213` — really encrypt; return only what the attack recovers.
- [ ] `frontend/src/app/gateway/page.tsx:308-340` — four timers → backend calls.

### Fixed text → live values (`frontend/src/app/`)

- [ ] `gateway/page.tsx` 83 (fake fallback ciphertext), 778, 874, 888-889
- [ ] `attack/page.tsx` 216, 360, 448, 452, 495, 518, 591
- [ ] `benchmark/page.tsx` 229, 252 (fields the backend never sends), 239, 359-362
- [ ] `page.tsx` 21-26

### Backend, shop, packages

- [ ] `backend/benchmark_engine.py:137-143` — compare measured numbers.
- [ ] `backend/quantum_simulator.py:204-234` — hybrid attack is all fixed text.
- [ ] `backend/migration_wizard.py:46-101` — same roadmap for every algorithm.
- [ ] `backend/proxy_server.py:160, 261, 325` — fixed shop address and port; 269 invents an order ID.
- [ ] `shopeasy/src/app/success/page.tsx:10-12, 40`; `layout.tsx:28` (`SE-88219`, also `gateway/page.tsx:447`, `pay/[id]/page.tsx:104`).
- [ ] `npm-proxy/bin/cli.js:142, 186` — assumes 2999.

### Sample data

- [ ] `gateway/page.tsx:63-76`, `pay/[id]/page.tsx:15-24`, `checkout/page.tsx:106-111` — pick a random record from `backend/data/mock_transactions.json` and generate fake card numbers.

### Can stay fixed

- Standards facts and the scanner table (add the missing entries).
- Kyber "attack fails": there is no N to factor. For something real, decrypt with a wrong key and let AES-GCM reject it.
- RSA-2048 estimates (`attack/page.tsx:730-738`): cite a source. The 8-hour figure (Gidney and Ekerå) assumes about 20 million physical qubits.

## Not tested

Docker image, a real phone, a real Wireshark capture, and whether the packages are published.
