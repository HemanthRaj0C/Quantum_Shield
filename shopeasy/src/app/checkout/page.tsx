"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CreditCard, QrCode, Lock, ShieldCheck, Loader2 } from "lucide-react";
import Link from "next/link";
import { seal, type PublicKey } from "@/lib/envelope";
import { parseItems, orderTotal, orderDescription, type OrderLine } from "@/lib/catalog";
import { randomTestPayer } from "@/lib/testData";

/** The proxy runs on the same host as the shop, on port 8443. */
const proxyUrl = () => process.env.NEXT_PUBLIC_PROXY_URL ?? `${window.location.protocol}//${window.location.hostname}:8443`;

async function getJson(url: string, options?: RequestInit) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const items = searchParams.get("items") ?? "";

  let lines: OrderLine[] = [];
  try {
    if (items) lines = parseItems(items);
  } catch {
    lines = [];
  }
  const total = orderTotal(lines);
  const productName = orderDescription(lines);

  const [method, setMethod] = useState<"card" | "upi">("card");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [upiId, setUpiId] = useState("");

  function fillTestData() {
    const t = randomTestPayer();
    setCardName(t.name);
    setCardNumber(t.cardNumber);
    setCardExpiry(t.expiry);
    setCardCvv(t.cvv);
    setUpiId(t.upiId);
  }

  // Random values are generated after mounting, so server and browser render the same HTML.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fillTestData();
  }, []);

  async function handlePayment(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // The proxy's mode decides which public key the browser seals the payment to.
      const status = await getJson(`${proxyUrl()}/api/proxy/status`).catch(() => {
        throw new Error("The payment proxy is not reachable. Nothing was charged.");
      });
      const publicKey: PublicKey = status.pqc_active
        ? await getJson(`${proxyUrl()}/api/proxy/pubkey`)
        : await getJson("/api/pay");

      const details = method === "upi"
        ? { method, upi_id: upiId }
        : { method, card_name: cardName, card_number: cardNumber, card_expiry: cardExpiry, cvv: cardCvv };
      const payment = { ...details, items, amount: total, timestamp: new Date().toISOString() };

      // Only the sealed envelope leaves the browser: no amount or card digits beside it.
      const data = await getJson(`${proxyUrl()}/proxy/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ envelope: seal(payment, publicKey) }),
      });

      // The receipt page asks the merchant for the order; the URL only says which one.
      const query = new URLSearchParams({ order_id: data.order_id, tx_hash: data.tx_hash }).toString();

      router.push(`/success?${query}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed.");
      setLoading(false);
    }
  }

  if (lines.length === 0) {
    return (
      <div style={{ padding: "60px", textAlign: "center" }}>
        <p style={{ marginBottom: "16px" }}>There is nothing to check out.</p>
        <Link href="/" className="btn-shopeasy">Return to the store</Link>
      </div>
    );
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
                value={`₹ ${total.toLocaleString("en-IN")}`}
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

            <button type="button" onClick={fillTestData} style={{ alignSelf: "flex-start", background: "none", border: "none", color: "#4f46e5", fontWeight: 700, fontSize: "12px", cursor: "pointer", padding: 0 }}>
              Fill with new test data
            </button>

            <button
              type="submit"
              disabled={loading}
              className="btn-shopeasy"
              style={{ marginTop: "12px", padding: "14px", fontSize: "16px" }}
            >
              {loading ? (
                <><Loader2 size={18} style={{ animation: "spin 0.7s linear infinite" }} /> Processing...</>
              ) : (
                <><Lock size={18} /> Pay ₹{total.toLocaleString("en-IN")} Securely</>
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
              <p style={{ fontSize: "12px", color: "#64748b" }}>{lines.reduce((n, l) => n + l.quantity, 0)} item(s)</p>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "13px", color: "#475569" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Subtotal:</span>
              <span style={{ fontWeight: 700 }}>₹{total.toLocaleString("en-IN")}</span>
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
              <span style={{ color: "#4f46e5" }}>₹{total.toLocaleString("en-IN")}</span>
            </div>
          </div>

          <div style={{ marginTop: "20px", padding: "12px", borderRadius: "8px", background: "#f8fafc", border: "1px solid #e2e8f0", fontSize: "12px", color: "#64748b", display: "flex", alignItems: "center", gap: "8px" }}>
            <ShieldCheck size={18} color="#16a34a" />
            <span>Payment details are encrypted in your browser before they are sent. Test data only.</span>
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
