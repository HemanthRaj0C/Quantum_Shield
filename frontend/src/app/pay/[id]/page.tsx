"use client";

import { use, useState } from "react";
import { CheckCircle, Shield } from "lucide-react";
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
    <div style={{ minHeight: "100vh", background: "#020817", color: "#f1f5f9", display: "flex", justifyContent: "center", padding: "20px" }}>
      <div style={{ width: "100%", maxWidth: "420px" }}>
        <h1 style={{ display: "flex", gap: "10px", justifyContent: "center", alignItems: "center", fontSize: "20px", margin: "8px 0 20px" }}>
          <Shield size={22} color="#06b6d4" /> Phone checkout
        </h1>
        <div style={{ background: "rgba(15,22,41,0.9)", border: "1px solid rgba(6,182,212,0.2)", borderRadius: "16px", padding: "22px" }}>
          {receipt ? (
            <div style={{ textAlign: "center" }}>
              <CheckCircle size={44} color="#22c55e" style={{ margin: "0 auto 12px" }} />
              <h2 style={{ fontSize: "18px", marginBottom: "8px" }}>Payment received</h2>
              <p style={{ fontSize: "13px", color: "#94a3b8", marginBottom: "6px" }}>
                {receipt.order_id} · ₹{receipt.amount.toLocaleString("en-IN")}
              </p>
              <p style={{ fontSize: "13px", color: MODE_INFO[receipt.mode].color, marginBottom: "18px" }}>
                Sent as {receipt.wire_bytes} bytes, protected with {MODE_INFO[receipt.mode].label}. See the laptop screen.
              </p>
              <button className="btn-outline" onClick={() => setReceipt(null)} style={{ width: "100%", justifyContent: "center", padding: "10px" }}>
                Send another payment
              </button>
            </div>
          ) : (
            <>
              <PaymentForm busy={busy} onPay={pay} />
              {error && <p style={{ color: "#ef4444", fontSize: "13px", marginTop: "10px" }}>{error}</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
