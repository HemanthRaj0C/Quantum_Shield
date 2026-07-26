"use client";

import { useState, use } from "react";
import { Lock, Shield, CheckCircle, Zap, ArrowRight, Loader2, RefreshCw } from "lucide-react";

const BANKS = ["SBI", "HDFC", "ICICI", "Axis", "PNB", "Kotak", "Yes Bank"];

export default function MobilePayPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const sessionId = resolvedParams.id;

  const [form, setForm] = useState({
    sender_name: "",
    sender_account: "4829" + Math.floor(100000 + Math.random() * 900000),
    receiver_name: "Merchant / QuantumShield Demo",
    receiver_account: "918273645019",
    amount: "5000",
    bank: "SBI",
    transaction_type: "UPI",
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.sender_name.trim()) {
      setError("Please enter your name");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/session/${sessionId}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          amount: parseFloat(form.amount),
          timestamp: new Date().toISOString(),
          status: "completed",
        }),
      });

      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process payment");
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setSuccess(false);
    setForm((prev) => ({ ...prev, amount: "5000" }));
  }

  return (
    <div style={{ minHeight: "100vh", background: "#020817", color: "#f1f5f9", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "20px" }}>
      <div style={{ width: "100%", maxWidth: "420px" }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px", justifyContent: "center", marginBottom: "24px" }}>
          <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "linear-gradient(135deg, #06b6d4, #0891b2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Shield size={20} color="#020817" />
          </div>
          <span style={{ fontWeight: 800, fontSize: "20px", letterSpacing: "-0.02em" }}>
            Quantum<span style={{ color: "#06b6d4" }}>Pay</span>
          </span>
          <span style={{ fontSize: "11px", background: "rgba(6,182,212,0.15)", color: "#06b6d4", padding: "2px 8px", borderRadius: "6px", fontWeight: 600 }}>
            Session: {sessionId}
          </span>
        </div>

        {/* Form Card */}
        {!success ? (
          <div style={{ background: "rgba(15, 22, 41, 0.9)", border: "1px solid rgba(6, 182, 212, 0.2)", borderRadius: "20px", padding: "28px", boxShadow: "0 12px 32px rgba(0,0,0,0.5)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "20px", paddingBottom: "14px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
              <Lock size={18} color="#06b6d4" />
              <div>
                <h2 style={{ fontSize: "16px", fontWeight: 700 }}>NPCI Unified Payments</h2>
                <p style={{ fontSize: "11px", color: "#94a3b8" }}>Real-time UPI Encrypted Transfer</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label style={labelStyle}>Your Name (Sender)</label>
                <input
                  type="text"
                  placeholder="e.g. Prof. Sharma / Examiner"
                  value={form.sender_name}
                  onChange={(e) => setForm({ ...form, sender_name: e.target.value })}
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Payment Amount (₹)</label>
                <input
                  type="number"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  min="1"
                  required
                  style={{ ...inputStyle, fontSize: "20px", fontWeight: 700, color: "#06b6d4" }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={labelStyle}>Bank</label>
                  <select value={form.bank} onChange={(e) => setForm({ ...form, bank: e.target.value })} style={inputStyle}>
                    {BANKS.map((b) => <option key={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Type</label>
                  <select value={form.transaction_type} onChange={(e) => setForm({ ...form, transaction_type: e.target.value })} style={inputStyle}>
                    <option value="UPI">UPI</option>
                    <option value="NEFT">NEFT</option>
                    <option value="IMPS">IMPS</option>
                  </select>
                </div>
              </div>

              {error && (
                <p style={{ color: "#ef4444", fontSize: "13px" }}>⚠ {error}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                style={{
                  marginTop: "8px",
                  width: "100%",
                  padding: "14px",
                  borderRadius: "12px",
                  background: "linear-gradient(135deg, #06b6d4, #0891b2)",
                  color: "#020817",
                  border: "none",
                  fontWeight: 700,
                  fontSize: "16px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                }}
              >
                {loading ? (
                  <><Loader2 size={20} style={{ animation: "spin 0.7s linear infinite" }} /> Encrypting & Sending...</>
                ) : (
                  <><Zap size={20} /> Pay ₹{parseFloat(form.amount || "0").toLocaleString()} via UPI <ArrowRight size={20} /></>
                )}
              </button>
            </form>
          </div>
        ) : (
          /* Success Screen */
          <div style={{ background: "rgba(15, 22, 41, 0.9)", border: "1px solid rgba(34, 197, 94, 0.4)", borderRadius: "20px", padding: "36px 28px", textAlign: "center", boxShadow: "0 12px 32px rgba(34, 197, 94, 0.15)" }}>
            <div style={{ width: "64px", height: "64px", borderRadius: "50%", background: "rgba(34, 197, 94, 0.15)", border: "2px solid #22c55e", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px" }}>
              <CheckCircle size={36} color="#22c55e" />
            </div>

            <h2 style={{ fontSize: "22px", fontWeight: 800, color: "#22c55e", marginBottom: "6px" }}>Payment Successful</h2>
            <p style={{ fontSize: "13px", color: "#94a3b8", marginBottom: "24px" }}>Transaction encrypted and submitted to bank server.</p>

            <div style={{ background: "rgba(0,0,0,0.4)", padding: "16px", borderRadius: "12px", textAlign: "left", fontSize: "13px", display: "flex", flexDirection: "column", gap: "8px", marginBottom: "24px" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#94a3b8" }}>Sender:</span>
                <span style={{ fontWeight: 600 }}>{form.sender_name}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#94a3b8" }}>Amount:</span>
                <span style={{ fontWeight: 700, color: "#06b6d4" }}>₹{parseFloat(form.amount).toLocaleString()}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#94a3b8" }}>Bank:</span>
                <span style={{ fontWeight: 600 }}>{form.bank} ({form.transaction_type})</span>
              </div>
            </div>

            <p style={{ fontSize: "12px", color: "#06b6d4", marginBottom: "20px" }}>
              📱 Look at the main laptop screen to see your transaction being intercepted live!
            </p>

            <button
              onClick={handleReset}
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: "10px",
                background: "transparent",
                border: "1px solid rgba(6,182,212,0.4)",
                color: "#06b6d4",
                fontWeight: 600,
                fontSize: "14px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              <RefreshCw size={16} /> Send Another Payment
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: "11px",
  fontWeight: 600,
  color: "#94a3b8",
  textTransform: "uppercase",
  letterSpacing: "0.06em",
  marginBottom: "6px",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "12px 14px",
  borderRadius: "10px",
  border: "1px solid rgba(6, 182, 212, 0.2)",
  background: "rgba(255,255,255,0.04)",
  color: "#fff",
  fontSize: "14px",
  outline: "none",
};
