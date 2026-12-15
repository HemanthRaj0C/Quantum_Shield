"use client";

import Pill from "@/components/Pill";
import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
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

  const field = (key: keyof Details, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="field">
      {label}
      <input className="input" required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...extra} />
    </label>
  );

  return (
    <form onSubmit={submit} className="stack" style={{ gap: 14 }}>
      <div className="segmented fill">
        <Pill />
        {(["card", "upi"] as const).map((m) => (
          <button key={m} type="button" aria-pressed={method === m} onClick={() => setMethod(m)}>
            {m === "card" ? "Card" : "UPI"}
          </button>
        ))}
      </div>
      {field("sender_name", "Payer name")}
      {method === "card" ? (
        <>
          {field("card_number", "Card number (test)", { inputMode: "numeric" })}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {field("expiry", "Expiry")}
            {field("cvv", "CVV", { type: "password", maxLength: 4 })}
          </div>
        </>
      ) : field("upi_id", "UPI ID")}
      {field("amount", "Amount (₹)", { type: "number", min: 1 })}
      {error && <p className="error">{error}</p>}
      <button type="button" className="link-btn" style={{ alignSelf: "flex-start" }} onClick={fill}>
        <RefreshCw size={13} /> New test data
      </button>
      <button type="submit" disabled={busy || !Number(form.amount)} className="btn wide">
        {busy ? <><Loader2 size={16} className="spin" /> Encrypting and sending</> : <>Pay ₹{Number(form.amount || 0).toLocaleString("en-IN")}</>}
      </button>
    </form>
  );
}
