"use client";

import Pill from "@/components/Pill";
import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import ProductIcon from "@/components/ProductIcon";
import Link from "next/link";
import { seal, type PublicKey } from "@/lib/envelope";
import { parseItems, orderTotal, type OrderLine } from "@/lib/catalog";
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
      <main className="shop stack" style={{ alignItems: "center" }}>
        <p>There is nothing to check out.</p>
        <Link href="/" className="btn">Return to the store</Link>
      </main>
    );
  }

  const field = (label: string, value: string, set: (v: string) => void, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="field">
      {label}
      <input className="input" type="text" required value={value} onChange={(e) => set(e.target.value)} {...extra} />
    </label>
  );
  const amount = `₹${total.toLocaleString("en-IN")}`;

  return (
    <main className="shop">
      <h1 style={{ marginBottom: 24 }}>Checkout</h1>
      <div className="checkout">
        <section className="card">
          <form onSubmit={handlePayment} className="stack">
            <div className="tabs" style={{ marginTop: 0, marginBottom: 6 }}>
              <Pill />
              <button type="button" aria-pressed={method === "card"} onClick={() => setMethod("card")}>Credit / Debit Card</button>
              <button type="button" aria-pressed={method === "upi"} onClick={() => setMethod("upi")}>UPI / NetBanking</button>
            </div>

            {method === "card" ? (
              <>
                {field("Name on card", cardName, setCardName)}
                {field("Card number", cardNumber, setCardNumber, { inputMode: "numeric" })}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  {field("Expiry (MM/YY)", cardExpiry, setCardExpiry)}
                  {field("CVV", cardCvv, setCardCvv, { type: "password", maxLength: 4 })}
                </div>
              </>
            ) : (
              field("UPI ID", upiId, setUpiId)
            )}

            <button type="button" className="link-btn" style={{ alignSelf: "flex-start" }} onClick={fillTestData}>Fill with new test data</button>
            {error && <p role="alert" className="notice">{error}</p>}
            <button type="submit" disabled={loading} className="btn">
              {loading ? <><Loader2 size={17} className="spin" /> Processing payment</> : `Pay ${amount}`}
            </button>
          </form>
        </section>

        <aside className="card stack">
          <h2>Order summary</h2>
          {lines.map((l) => (
            <div key={l.product.id} className="row" style={{ flexWrap: "nowrap" }}>
              <div className="tile" style={{ width: 48, height: 48, aspectRatio: "auto", background: "var(--surface-2)", flexShrink: 0 }}>
                <ProductIcon id={l.product.id} size={22} />
              </div>
              <span className="small" style={{ flex: 1 }}>{l.quantity > 1 ? `${l.quantity} x ` : ""}{l.product.name}</span>
              <span className="small">₹{(l.product.price * l.quantity).toLocaleString("en-IN")}</span>
            </div>
          ))}
          <div className="row between" style={{ paddingTop: 14, borderTop: "1px solid var(--line)" }}>
            <span>Total, taxes and shipping included</span>
            <span className="price">{amount}</span>
          </div>
          <p className="muted small">Payment details are encrypted in your browser before they are sent. Test data only.</p>
        </aside>
      </div>
    </main>
  );
}

export default function ShopEasyCheckoutPage() {
  return (
    <Suspense fallback={<p className="shop muted">Loading checkout</p>}>
      <CheckoutContent />
    </Suspense>
  );
}
