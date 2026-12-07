import { NextResponse } from "next/server";
import crypto from "crypto";

// ─────────────────────────────────────────────────────────────────────────────
// ShopEasy Demo RSA Configuration
// ⚡ CHANGE THESE to test Shor's algorithm on different moduli:
//
//   p: 3,  q: 5  → N: 15   (classic Shor demo)
//   p: 3,  q: 7  → N: 21
//   p: 5,  q: 7  → N: 35
//   p: 7,  q: 11 → N: 77   ← current
//   p: 11, q: 13 → N: 143
//
// NOTE: The real RSA-2048 keypair below uses `modulusLength: 2048`.
//       These p, q, N values are small demo numbers the attack page uses
//       to run Shor's algorithm simulation (factoring real 2048-bit keys
//       is still infeasible without millions of quantum qubits).
// ─────────────────────────────────────────────────────────────────────────────
export const DEMO_RSA_CONFIG = {
  p: 503,
  q: 509,
  N: 256027,               // Modulus N = p × q
  e: 65537,            // Standard RSA public exponent
  modulusLength: 2048, // Real production RSA key size
};

// RSA-2048 keypair — generated ONCE at server startup, reused for all requests
const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
  modulusLength: DEMO_RSA_CONFIG.modulusLength,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});

let orderCounter = 10000;

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/pay
// Returns ShopEasy's RSA-2048 public key (PEM) so the browser can encrypt
// the payment payload client-side before sending to the proxy.
// Also returns demo rsa_config so the attack page knows which N to factor.
// ─────────────────────────────────────────────────────────────────────────────
export async function GET() {
  return NextResponse.json({
    public_key_pem: publicKey,
    rsa_config: {
      p: DEMO_RSA_CONFIG.p,
      q: DEMO_RSA_CONFIG.q,
      N: DEMO_RSA_CONFIG.N,
      e: DEMO_RSA_CONFIG.e,
      bits: DEMO_RSA_CONFIG.modulusLength,
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/pay
// Called by the ShopEasy backend after receiving forwarded traffic from
// the QuantumShield Reverse Proxy (port 8443).
// Confirms order creation and returns order confirmation details.
// ─────────────────────────────────────────────────────────────────────────────
export async function POST(req: Request) {
  const body = await req.json();

  orderCounter++;
  const orderId = body.order_id || `SE-${orderCounter}`;
  const amount = body.amount || 2999;
  const method = body.method || "card";
  const encryptedHex = body.encrypted_hex || "";

  return NextResponse.json({
    status: "SUCCESS",
    order_id: orderId,
    amount: amount,
    method: method,
    merchant: "ShopEasy Store",
    encrypted_hex: encryptedHex,
    rsa_config: {
      p: DEMO_RSA_CONFIG.p,
      q: DEMO_RSA_CONFIG.q,
      N: DEMO_RSA_CONFIG.N,
      e: DEMO_RSA_CONFIG.e,
      bits: DEMO_RSA_CONFIG.modulusLength,
    },
    timestamp: new Date().toISOString(),
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Decrypt utility — used for demo decryption verification only
// In a real system, decryption happens on a Hardware Security Module (HSM).
// ─────────────────────────────────────────────────────────────────────────────
export function decryptPayload(encryptedHex: string): string | null {
  try {
    const encryptedBuffer = Buffer.from(encryptedHex, "hex");
    const decrypted = crypto.privateDecrypt(
      { key: privateKey, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING },
      encryptedBuffer
    );
    return decrypted.toString("utf-8");
  } catch {
    return null;
  }
}
