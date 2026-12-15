"use client";

import { use, useState } from "react";
import { CheckCircle } from "lucide-react";
import PaymentForm from "@/components/PaymentForm";
import { getJson, postJson } from "@/lib/client";
import { seal, type PublicKey } from "@/lib/envelope";
import { MODE_INFO, type Receipt } from "@/lib/types";

/** The phone's checkout. The payment is encrypted here, on the phone, before it is sent. */
export default function MobilePayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function pay(payment: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    try {
      const key = await getJson<PublicKey>(`/api/session/${encodeURIComponent(id)}/key`);
      setReceipt(await postJson<Receipt>(`/api/session/${encodeURIComponent(id)}/pay`, { envelope: seal(payment, key) }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ maxWidth: 420, margin: "0 auto", padding: "28px 16px 48px" }}>
      <header className="center" style={{ marginBottom: 20 }}>
        <h2>Phone checkout</h2>
        <p className="muted small" style={{ marginTop: 6 }}>Encrypted on this phone before it is sent.</p>
      </header>
      <div className="card" style={{ padding: 20 }}>
        {receipt ? (
          <div className="stack center">
            <CheckCircle size={48} className="green" style={{ margin: "0 auto" }} />
            <h3>Payment received</h3>
            <p className="muted small">
              {receipt.order_id}, ₹{receipt.amount.toLocaleString("en-IN")}
            </p>
            <p className="small">
              Sent as {receipt.wire_bytes} bytes, protected with {MODE_INFO[receipt.mode].label}. See the laptop screen.
            </p>
            <button className="btn secondary wide" onClick={() => setReceipt(null)}>Send another payment</button>
          </div>
        ) : (
          <>
            <PaymentForm busy={busy} onPay={pay} />
            {error && <p className="error" style={{ marginTop: 10 }}>{error}</p>}
          </>
        )}
      </div>
    </main>
  );
}
