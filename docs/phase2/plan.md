# QuantumShield Phase II — master plan

Written 2026-12-08 against commit `cd7338e`. Nothing here is built yet.
This is the grouped roadmap. Each group gets its own detailed step-by-step plan when it starts.
Companion files: `known-issues.md` (bug list with line numbers), `ideas.md` (background and sources).

**Goal:** a gateway that protects a payment app against quantum attacks, with proof that it does.

**Story:** Phase I showed that payments can be broken. Phase II is a product that protects them.
This is still the registered title: a migration framework for financial transaction systems.

## Architecture

```
 Browser ──┐ hybrid TLS   ┌──────────────────────────┐  plain HTTP, this machine only
           ├────────────▶ │ GATEWAY (Go, new)        │ ─────────────────────────────▶ ShopEasy
 Phone  ───┘              │ lock · confirm · hide    │
                          │ event log · admin API    │ ◀── Dashboard (existing frontend/)
                          └──────────────────────────┘
 Flask backend/ stays as the "lab": Shor's, benchmarks, scanner, PDF report
```

New folders: `gateway/` (the product) and `scorecard/` (attacks that prove it).

## Rules for every group

- The gateway uses only the Go 1.27 standard library for lock, confirm and hide.
- Payment routes fail closed: if the gateway cannot read or verify a request, the shop never gets it.
- No fixed results on screen. Every number comes from a run, or cites a source.
- Fake data only.
- The demo works with no internet.
- Read the guide in `node_modules/next/dist/docs/` before writing Next.js code (`AGENTS.md`).
- Keep the old demo working until its replacement works. Delete old code last (Group 4).
- A group is finished only when its scorecard rows pass.

## Overview

| Group | You get | Rough effort, one person | Priority |
|---|---|---|---|
| 0. Clean up | No wrong screens | 4 days | Must |
| 1. Lock | The gateway, with post-quantum TLS | 2 weeks | Must |
| 2. Real attack | Real Shor's against a recorded payment | 1.5 weeks | Must |
| 3. Confirm | Phone approval for large payments | 2 weeks | Must |
| 4. Dashboard | Live exposure view, enforcement, CBOM | 1.5 weeks | Should |
| 5. Hide | Shop never gets the card number | 1 week | Should |
| 6. Measure | Results chapter with real numbers | 1 week | Should |
| 7. Demo day | One-command start, documents, script | 1 week | Must |
| 8. Switch | Signature algorithm changed by configuration | 1 week | Should (added 2026-12-08) |
| Bonus | Tamper-proof ledger | 1 week or more | If time |

Total without bonus: about 12 weeks. Must-only (0, 1, 2, 3, 7): about 7 weeks.
These are estimates, not measurements.
With teammates: after Group 1, Group 2 and Group 3 can run side by side.

---

## Group 0 — Clean up what stays

Only fix code that survives Phase II. Code that gets replaced is listed at the end.

- [ ] Scanner: add `ECDSA-P256`, `ECDH-P256`, `CRYSTALS-Kyber-768`; never show UNKNOWN as safe (screen and PDF).
- [ ] Benchmarks page: fix `NaN` and `( runs)`; separate time and security-bit charts; compute the winner and speed-up from the run.
- [ ] Check "184 bits" against the Kyber specification and correct it everywhere.
- [ ] Remove the `/live` links; replace fixed home page numbers.
- [ ] Flask: `debug=False`; return 400 (not 500) for bad input.
- [ ] Upgrade Next.js in both apps; clear lint errors.
- [ ] Sample data: random record from `backend/data/mock_transactions.json`; use Luhn-valid test card numbers (the current default `4532 8910 3847 1234` is not).
- [ ] ShopEasy: receipt shows the real product and order number; remove "256-Bit SSL" until Group 1 makes it true.
- [ ] ShopEasy: make sure one product costs more than ₹10,000 (needed in Group 3).

**Done when:** every page loads with no wrong or placeholder value, and lint and both builds pass.

## Group 1 — Lock (the gateway)

- [ ] `gateway/`: reverse proxy for every route to ShopEasy, TLS 1.3 with `X25519MLKEM768`.
- [ ] Local certificate with `mkcert` (not installed yet); trust it on the laptop **and the phone**. Test the phone in the first week.
- [ ] Event log: time, route, key exchange used (`r.TLS.CurveID`), result.
- [ ] ShopEasy listens on `127.0.0.1` only, so nobody can go around the gateway.
- [ ] Checkout: when opened through the gateway, send ordinary JSON to `/api/pay` on the same address. (Today it calls `localhost:8443`, which cannot work from a phone.) The old path stays until Group 2.
- [ ] If the shop is down, the payment fails. Never invent an order.
- [ ] Admin API: this machine only, with a password.
- [ ] `scorecard/`: one command that prints pass or fail per attack.

**Scorecard rows:** shop reachable only through the gateway; admin API refused from the network; shop down gives an error; default client gets `X25519MLKEM768`.

**Done when:** a card payment from laptop and phone goes through the gateway, and Wireshark shows the ML-KEM key share.

## Group 2 — Real attack

- [ ] Move `prototypes/shor_iter.py` into `backend/`; report `a`, `r`, qubits, attempts, time; replace the sleep and trial division.
- [ ] Legacy checkout (the "before" shop): small RSA key chosen per run from 143, 187, 209, 221, 247; send only `N` and `e`; AES-GCM payload with the AES key RSA-encrypted 4 bits at a time. Only 143 has been timed.
- [ ] Eavesdropper: a small TCP recorder that sits in front of either path and saves the raw bytes.
- [ ] "Time Machine" page (replaces the scripted Gateway page): record, run Shor's, show what was recovered. For the protected recording, show there is no small key to factor.
- [ ] Attack page: real ciphertext, real `N`, real circuit; stop saying "RSA-2048 broken".

**Scorecard rows:** record-then-crack recovers the card from the legacy path; the same recorder gets only TLS from the gateway path.

**Done when:** a payment made a minute ago is cracked live, with factors that came from measurements.

## Group 3 — Confirm (phone approval)

How it works: the gateway **holds** a large payment, so the shop needs no change.
The phone page is served by the gateway, shows the amount and payee the gateway received, and signs them with ML-DSA-65.

- [ ] Pairing: a one-time code printed in the gateway's terminal; the phone creates its key and registers the public key.
- [ ] Rule: approval needed above ₹10,000, **or** when the last hour's total passes ₹20,000 (example values, set in a config file).
- [ ] Signature covers amount, payee, request ID, hash of the request body and expiry. Forward exactly the bytes that were checked.
- [ ] Reject, timeout (60 s) or bad signature: the shop never sees the payment.
- [ ] Repeated payment: rejected as a duplicate.
- [ ] "Infected browser" switch for the demo: a script that changes the amount before it is sent.
- [ ] QR code generated locally (`qrcode.react` is already installed).

**Scorecard rows:** tampered after approval; replay; wrong key; timeout; many small payments; double-click gives one order.

**Done when:** a normal payment goes straight through, a large one waits for the phone, and the infected browser's changed amount appears on the phone and is rejected.

**Honest limits:** if the browser changes the amount *before* the gateway sees it, the protection is that you read it on the phone and refuse. Malware staying under both limits is not stopped. One paired phone. The key is in browser storage, not secure hardware.

## Group 4 — Dashboard

- [ ] Exposure view per route: sensitive records seen, how many arrived without post-quantum protection.
- [ ] Preview before enforcing: "this would block N% of recent visitors". Then require post-quantum on chosen routes.
- [ ] Export a CBOM (CycloneDX) of the algorithms actually seen in traffic. It covers only what passes the gateway.
- [ ] Migration roadmap generated from those findings (replaces the same-for-everything roadmap).
- [ ] Remove old code: `backend/proxy_server.py`, `backend/quantumshield_proxy/`, `npm-proxy/`, the old phone session flow, app-level Kyber in the checkout.

**Scorecard rows:** classical-only client blocked on an enforced route and allowed elsewhere; CBOM passes the CycloneDX schema.

**Done when:** `curl --curves X25519` shows up as exposed, and is refused after one click.

## Group 5 — Hide (card vault)

- [ ] Replace card number and UPI ID with tokens before forwarding; never forward the CVV.
- [ ] Detect by field name, plus a Luhn check for unexpected fields.
- [ ] Store real values with ML-KEM-768 + HKDF + AES-256-GCM; private key kept apart from the records.
- [ ] ShopEasy saves orders and has an orders page showing exactly what it received (it stores nothing today).

**Scorecard rows:** shop's stored orders contain no card number, CVV or UPI ID; stolen vault file cannot be read without the key.

**Done when:** you can open the shop's data in front of the panel and find only tokens.

## Group 6 — Measure

- [ ] Handshake time and bytes: classical vs hybrid, with added delay and packet loss (`tc netem`, needs `sudo`).
- [ ] Time added by the gateway per request (median and 95th percentile).
- [ ] Key, ciphertext and signature sizes, measured.
- [ ] CSV and charts, compared with the base paper's findings.

**Done when:** one command reproduces every number in the report.

## Group 7 — Demo day and documents

- [ ] One start script: finds the laptop's IP, issues the certificate, starts everything.
- [ ] Threat model, one page: what is protected, what is not.
- [ ] New README and architecture diagram; retire the outdated `STATUS_REPORT.md`.
- [ ] Five-minute script: crack the old shop, add the gateway, infected browser, dashboard, open the shop's data.
- [ ] Rehearse with internet off and on the review-day hotspot; record a backup video.
- [ ] Dissertation chapters or paper.

**Threat model must say:** the website certificate is still classical; hybrid TLS and gateway products already exist (the contribution is the payment-focused combination and its measured proof); Shor's runs on toy keys in a simulator.

## Group 8 — Switch (algorithm agility)

Added after the 30 November 2026 lattice results (new quantum algorithms against the problems under ML-KEM and ML-DSA; not practical today). It is objective 6 in the review slides.

- [ ] First: check that a Go SLH-DSA library accepts signatures from `@noble/post-quantum`. **Not checked.**
- [ ] Phone signing algorithm chosen in the gateway's config file: ML-DSA-65 or SLH-DSA.
- [ ] Paired phone creates a key for the chosen algorithm; old signatures are refused after the switch.

**Done when:** changing the config moves approvals to SLH-DSA with no code change.

Hybrid TLS does not cover a quantum break of ML-KEM (X25519 also falls to Shor's), and this group does not change key exchange.

## Bonus

1. **Tamper-proof ledger:** Merkle tree of transactions with a signed root.

## Failure cases to test

1. Laptop IP changes and the phone no longer trusts the address (Group 7).
2. Phone locked or approval page closed: payment times out cleanly (Group 3).
3. Gateway or shop down: no false success (Group 1).
4. Amount missing, negative, text, or given twice in the JSON; non-JSON body: rejected, never treated as "small" (Group 3).
5. Pay clicked twice while waiting: one approval, one order (Group 3).

## Where the known issues go

| Issue | Handled in |
|---|---|
| Scanner, benchmark, `/live`, receipt, debug mode, Next.js, lint, fixed numbers | Group 0 |
| Shop-offline success, open admin routes, "zero code change", fake hybrid | Group 1 |
| RSA sends `p` and `q`, fake Shor's, scripted attack page | Group 2 |
| Phone QR blocked, only first phone payment shown, outside QR website | Replaced by Group 3 |
| Kyber XOR leak, three duplicate proxies | Removed in Group 4. **If a review comes first, fix the XOR with AES-GCM.** |
| Same roadmap for every algorithm | Group 4 |
| Outdated documents | Group 7 |

## Checked on 2026-12-08 (throwaway tests)

- ML-DSA-65 signature from `@noble/post-quantum` 0.6.1 verified in Go `crypto/mldsa`; a changed amount was rejected.
- A Go TLS server negotiated `X25519MLKEM768` with default `curl`, and `X25519` with `curl --curves X25519`.
- Not checked: phone certificate trust, which key exchange your phone's browser uses, SLH-DSA in Go.
