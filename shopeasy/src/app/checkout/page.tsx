"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CreditCard, QrCode, Lock, ShieldCheck, Loader2 } from "lucide-react";
import { ml_kem768 } from "@noble/post-quantum/ml-kem.js";

// ── Demo RSA encryption (textbook RSA + XOR stream cipher) ──────────────────
// 
// This is the encryption scheme the browser uses before sending to the proxy.
// It uses the SMALL demo N (e.g., N=143 from rsa_config) so that:
//   1. Shor's algorithm can actually factor N and recover private key d
//   2. The backend can truly decrypt the ciphertext (not just read vault metadata)
//
// Scheme:
//   k  = random session key (1 ≤ k < N)
//   c  = k^e mod N          ← RSA-encrypted session key (stored in vault)
//   ct = payload XOR prng(k) ← XOR-encrypted payload   (stored in vault)
// 
// Shor's: factor N → get p, q → d = e^-1 mod (p-1)(q-1) → k = c^d mod N → decrypt ct
// Kyber:  vault stores Kyber ciphertext instead → Shor's fails → only garbled data shown
// ─────────────────────────────────────────────────────────────────────────────

function modExp(base: bigint, exp: bigint, mod: bigint): bigint {
  let result = BigInt(1);
  base = base % mod;
  while (exp > BigInt(0)) {
    if (exp % BigInt(2) === BigInt(1)) result = (result * base) % mod;
    exp = exp >> BigInt(1);
    base = (base * base) % mod;
  }
  return result;
}

function xorEncrypt(str: string, k: number): string {
  const bytes = new TextEncoder().encode(str);
  const encrypted = bytes.map((b, i) => b ^ ((k * (i + 1)) % 256));
  return Array.from(encrypted)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function demoRsaEncrypt(
  e: number,
  N: number,
  payloadStr: string
): { rsa_encrypted_key: string; xor_encrypted_payload: string } {
  // Session key k: random, must be 1 ≤ k < N and coprime to N for invertibility
  const k = Math.floor(Math.random() * (N - 2)) + 1;
  // RSA encrypt: c = k^e mod N
  const c = modExp(BigInt(k), BigInt(e), BigInt(N));
  // XOR encrypt the full payload string
  const xorCt = xorEncrypt(payloadStr, k);
  return {
    rsa_encrypted_key: c.toString(),     // The ciphertext Shor's will decrypt
    xor_encrypted_payload: xorCt,        // The payload Shor's will recover
  };
}

// ── Real Kyber-768 KEM encryption (uses @noble/post-quantum, NIST FIPS 203) ──
//
// kyberEncrypt:
//   1. Parses the proxy's Kyber-768 public key (1184 bytes)
//   2. Calls mlkem768.encapsulate() → {ciphertext (1088 bytes), sharedSecret (32 bytes)}
//   3. XOR-encrypts the payment payload using sharedSecret as repeating key
//
// What Wireshark sees in KYBER mode:
//   kyber_ciphertext:        2176 hex chars (1088 bytes of lattice ciphertext)
//   kyber_encrypted_payload: XOR-encrypted payload bytes
//   NO rsa_encrypted_key, NO rsa_config, NO factoring target
//
// Why Shor's fails: Kyber is based on Module-LWE, not integer factorization.
// There is no N to factor, no period-finding attack applicable.
async function kyberEncrypt(
  publicKeyHex: string,
  payloadStr: string
): Promise<{ kyber_ciphertext: string; kyber_encrypted_payload: string }> {
  // Parse the 1184-byte Kyber-768 public key
  const pkBytes = Uint8Array.from(Buffer.from(publicKeyHex, "hex"));
  // Real KEM encapsulation: generates a random shared secret + ciphertext
  const { cipherText, sharedSecret } = ml_kem768.encapsulate(pkBytes);
  // XOR-encrypt payload with shared secret (repeating key)
  const payloadBytes = new TextEncoder().encode(payloadStr);
  const encrypted = payloadBytes.map((b, i) => b ^ sharedSecret[i % sharedSecret.length]);
  return {
    kyber_ciphertext: Buffer.from(cipherText).toString("hex"),
    kyber_encrypted_payload: Buffer.from(encrypted).toString("hex"),
  };
}
// ─────────────────────────────────────────────────────────────────────────────

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialAmount = searchParams.get("amount") || "2999";
  const productName =
    searchParams.get("product") === "smartwatch" ? "QuantumShield Apex Smartwatch Ultra"
    : searchParams.get("product") === "speaker"    ? "SonicPulse Waterproof Speaker"
    : searchParams.get("product") === "keyboard"   ? "CyberDesk Wireless Mechanical Keyboard"
    : "ShopEasy Pro Noise-Canceling Headphones";

  const [method, setMethod] = useState<"card" | "upi">("card");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [amount, setAmount] = useState<string>(initialAmount);
  const [cardName, setCardName] = useState<string>("Aarav Sharma");
  const [cardNumber, setCardNumber] = useState<string>("4532 8910 3847 1234");
  const [cardExpiry, setCardExpiry] = useState<string>("08/28");
  const [cardCvv, setCardCvv] = useState<string>("482");
  const [upiId, setUpiId] = useState<string>("aarav@sbi");

  useEffect(() => {
    if (initialAmount) setAmount(initialAmount);
  }, [initialAmount]);

  async function handlePayment(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // ── Step 0: Check proxy mode ───────────────────────────────────────────
      // Determines which encryption path to use:
      //   RSA_ONLY  → demo RSA + XOR (Shor's can crack it)
      //   KYBER_PQC → real Kyber-768 KEM (Shor's CANNOT crack it)
      let isKyberMode = false;
      try {
        const statusRes = await fetch("http://localhost:8443/api/proxy/status");
        if (statusRes.ok) {
          const statusData = await statusRes.json();
          isKyberMode = statusData.pqc_active === true;
        }
      } catch { /* proxy unreachable, fall back to RSA */ }

      // ── Step 1: Build payment payload ──────────────────────────────────────
      const rawPayload = method === "upi"
        ? {
            amount: parseInt(amount, 10) || 2999,
            method: "upi" as const,
            upi_id: upiId || "aarav@sbi",
            timestamp: new Date().toISOString(),
          }
        : {
            amount: parseInt(amount, 10) || 2999,
            method: "card" as const,
            card_name: cardName,
            card_number: cardNumber,
            card_expiry: cardExpiry,
            cvv: cardCvv,
            timestamp: new Date().toISOString(),
          };

      const paymentSummary = method === "upi"
        ? `UPI VPA: ${upiId}`
        : `Card ending ${cardNumber.replace(/\s/g, "").slice(-4)}`;

      let proxyRes: Response;

      if (isKyberMode) {
        // ────────────────────────────────────────────────────────────────
        // KYBER-768 PQC PATH
        // Browser fetches the proxy's real Kyber-768 public key, then runs
        // ML-KEM encapsulation (@noble/post-quantum) to produce:
        //   • kyber_ciphertext (1088 bytes) — lattice-based, Shor's fails
        //   • shared_secret (32 bytes) — used locally to encrypt the payload
        // Wireshark sees ONLY random-looking bytes, no card/UPI data.
        // ────────────────────────────────────────────────────────────────
        const pkRes = await fetch("http://localhost:8443/api/proxy/pubkey");
        if (!pkRes.ok) throw new Error("Failed to fetch Kyber public key from proxy");
        const { public_key_hex } = await pkRes.json();

        const { kyber_ciphertext, kyber_encrypted_payload } = await kyberEncrypt(
          public_key_hex,
          JSON.stringify(rawPayload)
        );

        proxyRes = await fetch("http://localhost:8443/api/proxy/pay/kyber", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kyber_ciphertext,
            kyber_encrypted_payload,
            amount: rawPayload.amount,
            method: rawPayload.method,
            payment_summary: paymentSummary,
          }),
        });
      } else {
        // ────────────────────────────────────────────────────────────────
        // RSA-ONLY PATH (VULNERABLE — intentionally breakable by Shor's)
        // Fetches small demo RSA public key (N, e) from merchant,
        // encrypts session key k as c = k^e mod N, XOR-encrypts payload.
        // Wireshark shows rsa_encrypted_key + xor_encrypted_payload.
        // Attack page factors N → recovers d → decrypts k → decrypts payload.
        // ────────────────────────────────────────────────────────────────
        const pubkeyRes = await fetch("/api/pay");
        if (!pubkeyRes.ok) throw new Error("Failed to fetch merchant RSA config");
        const { rsa_config } = await pubkeyRes.json();
        const { N, e } = rsa_config;

        const { rsa_encrypted_key, xor_encrypted_payload } = demoRsaEncrypt(
          e, N, JSON.stringify(rawPayload)
        );

        proxyRes = await fetch("http://localhost:8443/proxy/pay", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rsa_encrypted_key,
            xor_encrypted_payload,
            rsa_config,
            amount: rawPayload.amount,
            method: rawPayload.method,
            payment_summary: paymentSummary,
          }),
        });
      }

      if (!proxyRes.ok) throw new Error(`Proxy returned status ${proxyRes.status}`);
      const data = await proxyRes.json();

      // ── Step 5: Redirect to success page ───────────────────────────────────
      const query = new URLSearchParams({
        order_id: data.order_id || "SE-00000",
        amount: String(rawPayload.amount),
        product: productName,
        tx_hash: data.tx_hash || "0x00000000",
        pqc_secured: data.pqc_secured ? "true" : "false",
      }).toString();

      router.push(`/success?${query}`);
    } catch (err) {
      console.error("Payment error:", err);
      setError(err instanceof Error ? err.message : "Payment failed.");
      setLoading(false);
    }
  }

  return (
    <div className="shopeasy-container" style={{ maxWidth: "1000px" }}>
      
      {/* Header Banner */}
      <div style={{ margin: "20px 0 28px" }}>
        <h1 style={{ fontSize: "28px", fontWeight: 900, color: "#0f172a" }}>Checkout & Payment</h1>
        <p style={{ color: "#64748b", fontSize: "14px", marginTop: "4px" }}>
          Complete your purchase of <strong>{productName}</strong>.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: "28px", alignItems: "start" }}>
        
        {/* LEFT: Payment Form */}
        <div className="shopeasy-card" style={{ padding: "28px" }}>
          
          {/* Payment Method Selector */}
          <div style={{ display: "flex", gap: "12px", marginBottom: "24px" }}>
            <button
              type="button"
              onClick={() => setMethod("card")}
              style={{
                flex: 1, padding: "12px", borderRadius: "10px", fontWeight: 700, fontSize: "14px",
                cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
                border: `2px solid ${method === "card" ? "#4f46e5" : "#e2e8f0"}`,
                background: method === "card" ? "#e0e7ff" : "#ffffff",
                color: method === "card" ? "#4338ca" : "#64748b",
              }}
            >
              <CreditCard size={18} /> Credit / Debit Card
            </button>
            <button
              type="button"
              onClick={() => setMethod("upi")}
              style={{
                flex: 1, padding: "12px", borderRadius: "10px", fontWeight: 700, fontSize: "14px",
                cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
                border: `2px solid ${method === "upi" ? "#4f46e5" : "#e2e8f0"}`,
                background: method === "upi" ? "#e0e7ff" : "#ffffff",
                color: method === "upi" ? "#4338ca" : "#64748b",
              }}
            >
              <QrCode size={18} /> UPI / NetBanking
            </button>
          </div>

          <form onSubmit={handlePayment} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            
            {/* Amount Field (Read-only) */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label style={{ fontSize: "12px", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                  Order Total Payable (₹)
                </label>
                <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 600, display: "flex", alignItems: "center", gap: "4px" }}>
                  <Lock size={12} color="#16a34a" /> Locked Merchant Total
                </span>
              </div>
              <input
                type="text"
                value={`₹ ${parseInt(amount, 10).toLocaleString()}`}
                readOnly
                style={{
                  width: "100%", padding: "12px", borderRadius: "8px", marginTop: "6px",
                  border: "1px solid #cbd5e1", background: "#f1f5f9", fontSize: "16px", fontWeight: 800, color: "#0f172a", outline: "none", cursor: "not-allowed",
                }}
              />
            </div>

            {method === "card" ? (
              <>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                    Cardholder Name
                  </label>
                  <input
                    type="text"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                    required
                    style={{
                      width: "100%", padding: "12px", borderRadius: "8px", marginTop: "6px",
                      border: "1px solid #cbd5e1", background: "#ffffff", fontSize: "14px", outline: "none",
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                    Card Number
                  </label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    required
                    style={{
                      width: "100%", padding: "12px", borderRadius: "8px", marginTop: "6px",
                      border: "1px solid #cbd5e1", background: "#ffffff", fontSize: "14px", fontFamily: "monospace", outline: "none",
                    }}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                      Expiry (MM/YY)
                    </label>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      required
                      style={{
                        width: "100%", padding: "12px", borderRadius: "8px", marginTop: "6px",
                        border: "1px solid #cbd5e1", background: "#ffffff", fontSize: "14px", outline: "none",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                      CVV
                    </label>
                    <input
                      type="password"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      required
                      style={{
                        width: "100%", padding: "12px", borderRadius: "8px", marginTop: "6px",
                        border: "1px solid #cbd5e1", background: "#ffffff", fontSize: "14px", fontFamily: "monospace", outline: "none",
                      }}
                    />
                  </div>
                </div>
              </>
            ) : (
              <div>
                <label style={{ fontSize: "12px", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                  Virtual Payment Address (VPA / UPI ID)
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  required
                  style={{
                    width: "100%", padding: "12px", borderRadius: "8px", marginTop: "6px",
                    border: "1px solid #cbd5e1", background: "#ffffff", fontSize: "14px", outline: "none",
                  }}
                />
              </div>
            )}

            {/* Clean Commercial Payment Processing Banner */}
            {loading && (
              <div style={{ padding: "16px", borderRadius: "10px", background: "#e0e7ff", border: "1px solid #c7d2fe", color: "#4338ca", fontSize: "13px", fontWeight: 700, display: "flex", alignItems: "center", gap: "12px" }}>
                <Loader2 size={20} style={{ animation: "spin 0.7s linear infinite", flexShrink: 0 }} />
                <div>
                  <div>Processing Payment...</div>
                  <div style={{ fontSize: "11px", color: "#6366f1", fontWeight: 500, marginTop: "2px" }}>
                    Please do not close or refresh this page.
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div style={{ padding: "12px", borderRadius: "8px", background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626", fontSize: "13px" }}>
                ⚠️ {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-shopeasy"
              style={{ marginTop: "12px", padding: "14px", fontSize: "16px" }}
            >
              {loading ? (
                <><Loader2 size={18} style={{ animation: "spin 0.7s linear infinite" }} /> Processing...</>
              ) : (
                <><Lock size={18} /> Pay ₹{parseInt(amount, 10).toLocaleString()} Securely</>
              )}
            </button>

          </form>
        </div>

        {/* RIGHT: Order Summary Card */}
        <div className="shopeasy-card" style={{ padding: "24px" }}>
          <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", marginBottom: "16px" }}>Order Summary</h3>
          
          <div style={{ display: "flex", gap: "12px", marginBottom: "16px", paddingBottom: "16px", borderBottom: "1px solid #e2e8f0" }}>
            <div style={{ width: "48px", height: "48px", borderRadius: "8px", background: "#e0e7ff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "24px" }}>
              🛍️
            </div>
            <div>
              <p style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>{productName}</p>
              <p style={{ fontSize: "12px", color: "#64748b" }}>Qty: 1 · Verified Merchant Order</p>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "13px", color: "#475569" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Subtotal:</span>
              <span style={{ fontWeight: 700 }}>₹{parseInt(amount, 10).toLocaleString()}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Shipping Fee:</span>
              <span style={{ color: "#16a34a", fontWeight: 700 }}>FREE</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Taxes & GST:</span>
              <span>Included</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "16px", fontWeight: 900, color: "#0f172a", paddingTop: "12px", borderTop: "1px solid #e2e8f0" }}>
              <span>Total Payable:</span>
              <span style={{ color: "#4f46e5" }}>₹{parseInt(amount, 10).toLocaleString()}</span>
            </div>
          </div>

          <div style={{ marginTop: "20px", padding: "12px", borderRadius: "8px", background: "#f8fafc", border: "1px solid #e2e8f0", fontSize: "12px", color: "#64748b", display: "flex", alignItems: "center", gap: "8px" }}>
            <ShieldCheck size={18} color="#16a34a" />
            <span>256-Bit SSL Encrypted Checkout</span>
          </div>
        </div>

      </div>
    </div>
  );
}

export default function ShopEasyCheckoutPage() {
  return (
    <Suspense fallback={<div style={{ padding: "40px", textAlign: "center" }}>Loading checkout...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
