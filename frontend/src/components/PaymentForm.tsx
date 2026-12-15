"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Loader2, RefreshCw } from "lucide-react";
import { getJson } from "@/lib/client";

export interface Details {
  sender_name: string;
  card_number: string;
  expiry: string;
  cvv: string;
  upi_id: string;
  amount: string;
  bank: string;
  sender_account: string;
  receiver_name: string;
  receiver_account: string;
}

const EMPTY: Details = { sender_name: "", card_number: "", expiry: "", cvv: "", upi_id: "", amount: "", bank: "",
  sender_account: "", receiver_name: "", receiver_account: "" };

/** Payment fields, filled with random synthetic data from the backend. onPay receives what will be sealed. */
export default function PaymentForm({ busy, onPay }: { busy: boolean; onPay: (payment: Record<string, unknown>) => void }) {
  const [method, setMethod] = useState<"card" | "upi">("card");
  const [form, setForm] = useState<Details>(EMPTY);
  const [error, setError] = useState<string | null>(null);

  const fill = useCallback(async () => {
    try {
      const sample = await getJson<Details>("/api/sample-payment");
      setForm({ ...sample, amount: String(sample.amount) });
      setError(null);
    } catch {
      setError("Sample data is unavailable. Is the Flask backend running?");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fill();
  }, [fill]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const { card_number, expiry, cvv, upi_id, amount, ...common } = form;
    onPay({
      ...common,
      ...(method === "card" ? { card_number, expiry, cvv } : { upi_id }),
      method,
      amount: Number(amount),
      timestamp: new Date().toISOString(),
    });
  }

  const input: React.CSSProperties = { width: "100%", padding: "10px 12px", borderRadius: "10px", border: "1px solid var(--border, rgba(6,182,212,0.2))", background: "rgba(255,255,255,0.03)", color: "#f1f5f9", fontSize: "14px", marginTop: "4px" };
  const field = (key: keyof Details, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label style={{ fontSize: "11px", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", display: "block" }}>
      {label}
      <input required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} style={input} {...extra} />
    </label>
  );

  return (
    <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: "12px", textAlign: "left" }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
        {(["card", "upi"] as const).map((m) => (
          <button key={m} type="button" className="btn-outline" onClick={() => setMethod(m)}
            style={{ padding: "8px", justifyContent: "center", borderColor: method === m ? "var(--cyan)" : "var(--border)" }}>
            {m === "card" ? "Card" : "UPI"}
          </button>
        ))}
      </div>
      {field("sender_name", "Payer name")}
      {method === "card" ? (
        <>
          {field("card_number", "Card number (test)")}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            {field("expiry", "Expiry")}
            {field("cvv", "CVV", { type: "password", maxLength: 4 })}
          </div>
        </>
      ) : field("upi_id", "UPI ID")}
      {field("amount", "Amount (₹)", { type: "number", min: 1 })}
      {error && <p style={{ color: "#ef4444", fontSize: "12px" }}>{error}</p>}
      <button type="button" onClick={fill} style={{ background: "none", border: "none", color: "var(--cyan)", cursor: "pointer", fontSize: "12px", alignSelf: "flex-start", display: "flex", gap: "6px", alignItems: "center" }}>
        <RefreshCw size={12} /> New test data
      </button>
      <button type="submit" disabled={busy} className="btn-primary" style={{ width: "100%", justifyContent: "center", padding: "12px" }}>
        {busy ? <><Loader2 size={16} style={{ animation: "spin 0.7s linear infinite" }} /> Encrypting and sending...</> : <>Pay ₹{Number(form.amount || 0).toLocaleString("en-IN")} <ArrowRight size={16} /></>}
      </button>
    </form>
  );
}
