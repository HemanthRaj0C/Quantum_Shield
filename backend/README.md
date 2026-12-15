# quantumshield-proxy (Python)

## Run

From the repository root:

```bash
pip install ./backend
quantumshield-proxy --upstream http://localhost:3001 --port 8443 --mode KYBER_PQC
```

ML-KEM comes from Open Quantum Safe (`liboqs`).

## What it does

A proxy that sits between a checkout page and the shop's server.

| Mode | What the checkout sends | What the proxy does |
|---|---|---|
| `KYBER_PQC` | the payment sealed to the proxy's ML-KEM-768 key | opens it and posts `{"payment": ...}` to the shop's `/api/pay` |
| `RSA_ONLY` | the payment sealed with the shop's own demo RSA key | forwards `{"envelope": ...}` unchanged |

This is a student demonstration, not a production gateway.

- The checkout page has to build the sealed envelope itself (see `shopeasy/src/lib/envelope.ts`). It is not a zero-change drop-in.
- Traffic between the proxy and the shop is plain, so run both on the same machine.
- The keys and the captured records live in memory and are lost on restart.

## Envelope

`{v:1, mode, rsa?:{kid,n,e,wrapped}, kem?:{ct}, nonce, ciphertext}`. The payload is AES-256-GCM under
HKDF-SHA256 of the shared secret(s), with `quantumshield-v1:<mode>` as both HKDF info and associated data.

## Options

| Flag | Default |
|---|---|
| `--port`, `-p` | `8443` |
| `--upstream`, `-u` | `http://localhost:3001` |
| `--mode`, `-m` | `KYBER_PQC` |

## Routes

| Method | Route | Who can call it |
|---|---|---|
| GET | `/api/proxy/status`, `/api/proxy/pubkey` | anyone |
| POST | `/proxy/pay` with `{"envelope": ...}` | anyone |
| POST | `/api/proxy/activate` | this machine only |
| GET / POST | `/api/proxy/vault`, `/api/proxy/vault/clear` | this machine only |

Set `DASHBOARD_ORIGINS` (comma separated) if the dashboard is not on `http://localhost:3000`.

## ML-KEM-768 sizes

NIST security category 3. Public key 1,184 bytes, ciphertext 1,088 bytes, secret key 2,400 bytes.

In Docker, requests arrive from the container's network, so the "this machine only" routes refuse the dashboard.
The Docker image has not been tested.
