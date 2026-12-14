# QuantumShield Phase II — feature ideas (proposed 2026-12-08, none approved yet)

Theme: turn the demo into a migration tool. Discover → Prioritise → Migrate → Prove.

| # | Feature | What it does | Effort (rough estimate) |
|---|---|---|---|
| 1 | Cryptography discovery + CBOM | Scan a code folder and a live TLS endpoint; list algorithms with file/line; export CycloneDX CBOM | 3-4 weeks |
| 2 | Risk-based migration planner | Mosca's rule (data lifetime + migration time vs. years to a quantum computer) per finding; ordered plan checked against India's milestones | 1-2 weeks, needs 1 |
| 3 | Hybrid post-quantum TLS gateway | Proxy terminates TLS 1.3 with X25519MLKEM768 and forwards any route; app unchanged | 2-3 weeks |
| 4 | ML-DSA transaction signing | Sign each payment; tampered amount or receiver is rejected | 1 week |
| 5 | Network benchmark | Handshake time and bytes for classical, ML-KEM and hybrid under added delay and loss (`tc netem`) | 1-2 weeks |

Recommended: 1 + 2 + 3, with 5 as the results chapter. 4 if time remains.
Prior art for 1: PQCA CBOMkit. Do not claim to be first; scope to payment apps (Python + TypeScript + live TLS).

## Facts checked on 2026-12-08

- DST task force report (recommendations): critical information infrastructure 2027 / 2028 / 2029; other enterprises 2028 / 2030 / 2033; vendor CBOM submissions from FY 2027-28. Versions of the report differ; read the final PDF before quoting.
  - https://dst.gov.in/sites/default/files/Report_TaskForce_PQMigration_4Feb26%20(v1).pdf
  - https://dst.gov.in/quantum-safe-ecosystem-in-india
- RBI press release (May 2026), expert committee on financial-sector quantum security:
  - https://rbidocs.rbi.org.in/rdocs/PressRelease/PDFs/PR325298C71A0A576448B994AF2D9F3F97A59.PDF
- CycloneDX CBOM: https://cyclonedx.org/capabilities/cbom
- CBOMkit: https://researcher.ibm.com/blog/quantum-safe-cbomkit
- This machine: OpenSSL 3.5.9 lists X25519MLKEM768 and ML-DSA; `tc` is installed; nginx is not. A handshake was tested later the same day (see below).

These came from search summaries; the PDFs themselves have not been read.

## Product direction (added 2026-12-08, awaiting choice)

One product, "QuantumShield Gateway", in front of an unchanged app, with modules:

1. **Shield** (core): terminate hybrid post-quantum TLS (X25519MLKEM768), forward any route, show per connection whether it was post-quantum, optional "reject classical clients" mode.
2. **Sign**: verify ML-DSA signatures and a one-time nonce on payment requests/webhooks; reject tampered or replayed ones.
3. **Vault**: encrypt chosen fields (card, PAN) with ML-KEM + AES-256-GCM before the app stores them; only a separate service can decrypt.
4. **Seal**: ML-DSA signed receipts with an offline verifier.

Other standalone options: ML-DSA login tokens (large: signature is about 3.3 KB); a two-agent tunnel for service-to-service traffic.

Recommended: Shield + Sign, then Vault. Suggested language: Go (1.27.4 installed).

Verified 2026-12-08: Python 3.14 + OpenSSL 3.5.9 negotiated X25519MLKEM768 by default; a classical-only client fell back to X25519.

Limits to state openly: TLS certificates stay classical (browsers do not accept ML-DSA certificates yet), so TLS gives post-quantum secrecy, not post-quantum identity. Cloudflare, nginx and Caddy already offer hybrid TLS; the difference is the payment-focused bundle.

## Stand-out features (added 2026-12-08, awaiting choice)

1. **Exposure Meter + Autopilot**: per route, detect sensitive fields (card, UPI, PAN) and the connection's key exchange; show how many sensitive records crossed classically (harvestable); suggest, then enforce, "post-quantum only" on those routes.
2. **Phone approval**: phone holds an ML-DSA key, shows amount and payee, signs on tap; gateway rejects anything altered by the browser. Reuses the QR flow. Limit: key sits in browser storage, not secure hardware.
3. **Algorithm-break drill**: one switch moves signing from ML-DSA to SLH-DSA with no restart and no failed payments.
4. **Time Machine**: record the same payment with and without the gateway, then run real Shor on the toy-key recording; the hybrid one has nothing to factor in the same way.
5. **Tamper-evident ledger**: Merkle tree of transactions with an ML-DSA signed root (upgrades Seal).
6. **Split-key vault**: Vault private key split 2-of-3 (Shamir). Rebuilt in memory to decrypt, so not true threshold cryptography.

Recommended: 1, 2, 3 on top of Shield + Sign. Drop QKD, blockchain and chatbot add-ons.

Checked 2026-12-08: Go 1.27.4 exposes the key exchange per connection (`ConnectionState.CurveID`) and has `crypto/mldsa`. SLH-DSA is in OpenSSL 3.5.9 and liboqs; for Go it needs a library (not checked).
