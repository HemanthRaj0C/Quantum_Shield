# QuantumShield — Master Project Context File
> Drop this into any new Claude conversation and say:
> "Continue helping me with my QuantumShield project based on this context file."

---

## Who I Am
- Final year B.E CSE (Cyber Security) student
- Chennai Institute of Technology | Batch 2023–2027 | IV Year / VII Semester
- Subject Code: ES3701 (Project Phase I & II)
- Previous project reference: PowerLayer (battery-aware adaptive app behavior — Linux)

---

## Project Title
**QuantumShield: An Intelligent Migration Framework for Transitioning Financial Transaction Systems from Classical to Post-Quantum Cryptography**

---

## Core Concept
A Post-Quantum Cryptography (PQC) Migration & Demonstration Framework for Financial/UPI Payment Systems.
- Shows RSA-2048 getting cracked by Shor's Algorithm live
- Shows CRYSTALS-Kyber-768 resisting the same attack
- Acts as a transparent proxy layer any developer can drop on top of their existing system
- Provides a migration wizard to guide transition from classical to PQC
- Includes ShopEasy (fake e-commerce site) as the "victim" to demonstrate real-world interception

---

## Tech Stack
| Layer | Tool |
|---|---|
| Backend | Python 3.13, Flask |
| Classical crypto | `cryptography` library (RSA-2048, PKCS#1 v1.5) |
| PQC | `liboqs-python` (CRYSTALS-Kyber-768, NIST FIPS 203) |
| Quantum simulation | `qiskit` + `qiskit-aer` + `matplotlib` |
| PDF export | `reportlab` |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS v4 |
| Charts | Recharts |
| Icons | Lucide React |
| QR codes | `qrcode.react` |

---

## Project Structure
```
quantumshield/
├── backend/
│   ├── app.py                    # Flask entry — all routes
│   ├── classical_encryptor.py    # RSA-2048
│   ├── pqc_encryptor.py          # CRYSTALS-Kyber-768 via liboqs
│   ├── quantum_simulator.py      # Shor's Algorithm (Qiskit, N=15)
│   ├── benchmark_engine.py       # 1000 tx benchmark, stats
│   ├── vulnerability_scanner.py  # Algorithm risk DB
│   ├── migration_wizard.py       # 5-phase plan + PDF export
│   ├── session_manager.py        # Live QR multi-device state
│   ├── proxy_server.py           # Transparent upgrade proxy (NEW)
│   └── transaction_factory.py    # Synthetic dataset generator
├── frontend/
│   └── app/
│       ├── page.tsx              # Landing
│       ├── gateway/page.tsx      # Payment Gateway (BUTTON-DRIVEN)
│       ├── attack/page.tsx       # Attack Visualizer (BUTTON-DRIVEN)
│       ├── benchmark/page.tsx    # Benchmark Dashboard
│       ├── scanner/page.tsx      # Vulnerability Scanner
│       ├── migrate/page.tsx      # Migration Wizard (3-TAB)
│       └── live/page.tsx         # QR live interception demo
├── shopeasy/                     # Separate Next.js app port 3001
│   └── app/
│       ├── page.tsx              # Product page
│       ├── checkout/page.tsx     # Payment form (RSA encrypted)
│       └── success/page.tsx      # Confirmation
└── data/
    └── mock_transactions.json    # 1000 synthetic UPI transactions
```

---

## API Endpoints (Flask — port 5000)
| Endpoint | Method | Purpose |
|---|---|---|
| `/api/gateway/pay` | POST | Payment simulation (RSA/Kyber/Hybrid) |
| `/api/attack/rsa` | GET | Shor's on RSA — steps + verdict |
| `/api/attack/kyber` | GET | Shor's on Kyber — fails |
| `/api/attack/hybrid` | GET | Hybrid mode attack |
| `/api/attack/circuit` | GET | Qiskit circuit PNG |
| `/api/benchmark?n=N` | GET | Run N-transaction benchmark |
| `/api/scan` | POST | Algorithm risk scanner |
| `/api/migrate` | POST | 5-phase migration plan |
| `/api/report` | POST | PDF compliance report download |
| `/api/keys/compare` | GET | RSA 294B vs Kyber 1184B hex |
| `/api/system/ip` | GET | LAN IP for QR code generation |
| `/api/session/create` | POST | Live QR session |
| `/api/session/<id>/pay` | POST | Mobile payment to session |
| `/api/session/<id>/live` | GET | SSE live feed for laptop screen |
| `/api/session/<id>/mode` | POST | Switch encryption mode |
| `/api/proxy/activate` | POST | Activate proxy for target URL |
| `/api/proxy/log` | GET | Live proxy interception log |
| `/api/proxy/<path>` | POST/GET | Transparent proxy endpoint |

---

## Pages — Current State + What Needs Changing

### Landing Page (`/`)
✅ Done — cyber navy/cyan theme, animated scanlines, NIST FIPS 203 badge, stat cards, PQC timeline 2019–2035, features grid.
💡 Add: live transaction counter that increments every few seconds

### Payment Gateway (`/gateway`)
✅ Built — split screen, RSA/Hybrid/Kyber mode selector, NPCI log, attack panel, attacker verdict card
🔧 NEEDS: Button-driven flow instead of auto-playing
```
Flow:
1. User submits payment form → left panel completes normally
2. Right panel shows "Attacker monitoring..." waiting state
3. Button 1: "Intercept Packet" → byte-by-byte packet capture animation with timestamps
4. Button 2: "Analyse Cipher Structure" → technical analysis card (algo, key type, vulnerability status)
5. Button 3: "Launch Shor's Algorithm" → 3-4 second progress bar with step labels
   RSA: "Period found → factors computed → private key recovered"
   Kyber: "ERROR: No periodic structure — Attack Failed"
6. Button 4: "Decrypt Transaction Data"
   RSA: character-by-character reveal of full transaction in red + "Attacker can now: redirect funds / replay tx / sell credentials"
   Kyber: random chars that never resolve → "DECRYPTION IMPOSSIBLE"
Each button disables after click, shows checkmark when done.
```

### Attack Visualizer (`/attack`)
✅ Built — dual panel RSA vs Kyber, Qiskit circuit PNG, quantum security comparison
🔧 NEEDS: Manual step-through instead of auto-play
```
Flow:
- All 5 steps start locked (padlock icon, grey)
- Only Step 1 unlocked on load
- Each step has "Next Step →" button
- Clicking locks current (green checkmark) + unlocks next
- Step 2 RSA: fade in Qiskit circuit PNG with caption
- Step 5 RSA: red verdict banner drops in — "RSA-2048 BROKEN"
- Step 5 Kyber: green verdict banner drops in — "ATTACK FAILED — QUANTUM SAFE"
- After BOTH panels reach Step 5: reveal bottom comparison section
  "You just executed Shor's Algorithm on both. The math is the difference."
  RSA: 0 bits quantum security vs Kyber: 184 bits
  Button: "Run Full Benchmark →"
```

### Benchmark Dashboard (`/benchmark`)
✅ Done — runs N transactions, Recharts bar chart, statistical variance table (mean, median, P95, P99, 95% CI, ops/sec)
No major changes needed.

### Vulnerability Scanner (`/scanner`)
✅ Done — preset algorithm buttons, custom input, risk card with replacement
No major changes needed.

### Migration Wizard (`/migrate`)
✅ Built — 5-phase plan, 1-line SDK code view, PDF export
🔧 NEEDS: Full restructure into 3-tab interactive tool
```
TAB 1 — "See the Attack":
- ShopEasy store link + QR code (from /api/system/ip)
- Live interception log polling GET /api/proxy/log every 2 seconds
- Each entry: timestamp, RSA=EXPOSED (red) or Kyber=PROTECTED (green)
- Button: "Protect ShopEasy →" switches to Tab 2

TAB 2 — "Activate Protection":
- Text input pre-filled: "http://localhost:3001/api/pay"
- Animated arrow diagram: BEFORE (App→endpoint, RSA vulnerable) / AFTER (App→QuantumShield→endpoint, Kyber safe)
- Mode buttons: RSA Only / Hybrid Mode / Kyber-768
- "Activate QuantumShield Protection" button → POST /api/proxy/activate
- After activation: "Attempt to Factor Kyber Packet" button
  → GET /api/attack/kyber → condensed 3-step result → "INTERCEPTION FAILED" green card

TAB 3 — "Add to Your Project" (Cloudflare-style):
- Stack tabs: Python | Node.js | Django | FastAPI
- Each: install command (copyable) + before/after diff + proxy CLI alternative
- 3 green checkmarks: NIST FIPS 203 / Quantum-safe / Zero breaking changes
- Live stat: "X transactions protected today" from /api/proxy/log
```

### Live QR Demo (`/live`)
✅ Done — Two-screen experience, laptop shows QR, examiner scans on phone, live interception
This is the most impressive feature. Keep as-is.

---

## ShopEasy — Separate Victim Site (port 3001)
Fake e-commerce site that intentionally uses RSA-2048 at application layer.
Purpose: show real-world interception before/after QuantumShield protection.

Pages:
- `/` — product page: "Premium Wireless Headphones — ₹2,999" + Buy Now
- `/checkout` — payment form: Name, Card (16-digit), Expiry, CVV, UPI ID
  On Pay: encrypt with RSA via POST localhost:5000/api/encrypt/rsa
  Send encrypted payload to POST localhost:8443/proxy/pay
- `/success` — "✅ Payment Successful" + random order ID

Design: clean white e-commerce look (NOT dark — deliberately different from QuantumShield)

Run: `npm run dev -- --port 3001`

---

## Proxy Layer — The "Daily Driver" Feature
What makes QuantumShield more than a demo.
Any developer points their app at the proxy instead of their payment endpoint.
QuantumShield intercepts, upgrades encryption to Kyber-768, forwards to original destination.
Zero changes to their existing code.

```
BEFORE: App → RSA encrypt → Bank API
AFTER:  App → localhost:8443/proxy → Kyber upgrade → Bank API
```

Key file: `backend/proxy_server.py`
- POST /api/proxy/activate: register a target URL + mode
- GET /api/proxy/log: returns interception log (polled by migration page)
- POST/GET /api/proxy/<path>: transparent proxy endpoint

---

## What Makes It Feel Real (Not a Demo)
Things already done:
- Live QR code that examiner scans on their phone ← most impressive
- Real Qiskit 8-qubit circuit PNG ← actually runs quantum circuit
- Statistical benchmark (P95, P99, confidence intervals) ← real math

Things being added (button-driven improvements):
- Byte-by-byte packet capture animation with real timestamps
- Shor's progress bar with 3-4 second fill time (not instant)
- Character-by-character decryption reveal on RSA crack
- Step-locked attack visualizer (examiner manually progresses)
- "Attempt to Factor Kyber" button after protection activated

Things to still add:
- Live transaction counter on landing page (fake but plausible)
- "Cost of this attack" card after RSA cracks (₹ amount + PCI-DSS violation)
- ShopEasy integration in Tab 1 of migration page

---

## Research Papers (all collected)
| # | Title | Publisher | Section |
|---|---|---|---|
| 1 | Towards a Quantum-Resilient Future | IEEE 2024 | Background |
| 2 | PQC: Review of Techniques and Standardizations | IEEE 2023 | Background |
| 3 | Impact of Quantum Noise on Shor's Algorithm | IEEE 2025 | Attack |
| 4 | First Factorization of RSA-2048 by D-Wave | IEEE 2024 | Attack proof |
| 5 | Micro TLS Benchmarking PQ vs Classical | IEEE 2025 | BASE PAPER |
| 6 | CRYSTALS-Kyber on Embedded Devices | IEEE 2024 | PQC performance |
| 7 | Framework for Migrating to PQC | IEEE 2024 | Migration wizard |
| 8 | Toolchain for PQC Migration (QED) | IEEE 2024 | Vulnerability scanner |
| 9 | Cyber Threats in Financial Transactions | 2024 | Use case |

---

## Review Schedule
| Review | Date | Status |
|---|---|---|
| Review 0 | 02-06-2026 | ✅ Done |
| Review I | 02-06-2026 | ✅ Done |
| Review II | 03-07-2026 | ✅ Done |
| Review III | 03-08-2026 | Report + presentation |
| Rough dissertation | 10-08-2026 | — |
| Final dissertation | 13-08-2026 | — |
| Viva | 18-08-2026 | — |

---

## Viva Demo Flow (3 minutes)
1. `/gateway` — submit payment in RSA mode, manually step through 4 attack buttons, card details exposed
2. Switch to Kyber mode — same 4 buttons — attack fails, nothing exposed
3. `/attack` — manually step through both panels, show Qiskit circuit PNG
4. `/benchmark` — show 1000-transaction comparison charts
5. `/scanner` — scan RSA-2048, get HIGH risk result
6. `/migrate` Tab 1 — show ShopEasy + live interception log
7. `/migrate` Tab 2 — activate proxy, attempt to factor Kyber, fail
8. `/migrate` Tab 3 — show Cloudflare-style install (stack switcher)
9. `/live` — examiner scans QR on phone, enters amount, laptop shows interception live

---

## Startup Commands
```bash
# Terminal 1 — Flask backend
cd backend && python app.py          # port 5000

# Terminal 2 — QuantumShield frontend
cd frontend && npm run dev           # port 3000

# Terminal 3 — ShopEasy
cd shopeasy && npm run dev -- --port 3001  # port 3001
```

---

## SDG Mapping
- SDG 9 — Industry, Innovation and Infrastructure
- SDG 16 — Peace, Justice and Strong Institutions
- SDG 17 — Partnerships for the Goals (NIST international PQC)

---

## Key Terms
- **Shor's Algorithm** — quantum algorithm that breaks RSA via integer factorization
- **CRYSTALS-Kyber (FIPS 203)** — NIST approved PQC key encapsulation
- **CRYSTALS-Dilithium (FIPS 204)** — NIST approved PQC digital signature
- **LWE** — Learning With Errors — math Kyber is based on, quantum-hard
- **liboqs** — Open Quantum Safe Python library
- **Qiskit** — IBM quantum simulator (runs on classical hardware)
- **Harvest now decrypt later** — steal encrypted data today, decrypt when quantum matures
- **KEM** — Key Encapsulation Mechanism (what Kyber is — not direct encryption)
- **Hybrid Mode** — RSA + Kyber dual-layer (transition strategy)
- **NPCI** — National Payments Corporation of India (UPI infrastructure)

---

## Notes for Next Session
- Project is mostly built — focus is on UI improvements not new backend features
- Three pages need refactoring: /gateway (button-driven), /attack (step-locked), /migrate (3-tab)
- ShopEasy is a new separate Next.js app to build (simple — one evening)
- proxy_server.py needs to be added to backend
- The "daily driver" value comes from the proxy layer — emphasize this
- Examiner/mentor should feel like they ran the attack themselves, not watched it
- The /live QR demo is the most impressive feature — use it last for maximum impact
