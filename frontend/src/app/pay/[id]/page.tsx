"use client";

import { useState, use } from "react";
import { Lock, Shield, CheckCircle, Zap, ArrowRight, Loader2, RefreshCw, CreditCard, Building2, ShoppingBag } from "lucide-react";

const BANKS = ["SBI", "HDFC", "ICICI", "Axis", "PNB", "Kotak", "Yes Bank"];

export default function MobilePayPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const sessionId = resolvedParams.id;

  const [payMethod, setPayMethod] = useState<"card" | "upi">("card");

  const [form, setForm] = useState({
    sender_name: "Aarav Sharma",
    card_number: "4532 8910 3847 1234",
    expiry: "08/28",
    cvv: "482",
    upi_id: "aarav@sbi",
    sender_account: "482910384712",
    receiver_name: "ShopEasy Merchant",
    receiver_account: "918273645019",
    amount: "4500",
    bank: "SBI",
    transaction_type: "Credit/Debit Card",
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
          transaction_type: payMethod === "card" ? "Credit/Debit Card" : "UPI",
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
  }

  const labelStyle: React.CSSProperties = {
    display: "block", fontSize: "11px", fontWeight: 700,
    color: "#64748b", textTransform: "uppercase",
    letterSpacing: "0.06em",
  };

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "10px 14px", borderRadius: "10px",
    border: "1px solid rgba(6, 182, 212, 0.2)", background: "rgba(255,255,255,0.03)",
    color: "#f1f5f9", fontSize: "14px", outline: "none",
  };

  return (
    <div style={{ minHeight: "100vh", background: "#020817", color: "#f1f5f9", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "20px" }}>
      <div style={{ width: "100%", maxWidth: "420px" }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px", justifyContent: "center", marginBottom: "20px" }}>
          <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "linear-gradient(135deg, #06b6d4, #0891b2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Shield size={20} color="#020817" />
          </div>
          <span style={{ fontWeight: 800, fontSize: "20px", letterSpacing: "-0.02em" }}>
            ShopEasy <span style={{ color: "#06b6d4" }}>Checkout</span>
          </span>
        </div>

        {/* Form Card */}
        {!success ? (
          <div style={{ background: "rgba(15, 22, 41, 0.9)", border: "1px solid rgba(6, 182, 212, 0.2)", borderRadius: "16px", padding: "24px", backdropFilter: "blur(16px)" }}>
            
            {/* Merchant Order Summary */}
            <div style={{ padding: "12px 14px", borderRadius: "10px", background: "rgba(6,182,212,0.08)", border: "1px solid rgba(6,182,212,0.2)", marginBottom: "20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <ShoppingBag size={18} color="#06b6d4" />
                <div>
                  <p style={{ fontSize: "13px", fontWeight: 700 }}>ShopEasy Merchant Store</p>
                  <p style={{ fontSize: "11px", color: "#64748b" }}>Checkout #SE-88219 · E-Commerce Payment</p>
                </div>
              </div>
              <span style={{ fontSize: "16px", fontWeight: 800, color: "#06b6d4" }}>₹{parseFloat(form.amount || "0").toLocaleString("en-IN")}</span>
            </div>

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              
              {/* Payment Method Switcher */}
              <div>
                <label style={labelStyle}>Payment Method</label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginTop: "6px" }}>
                  <button
                    type="button"
                    onClick={() => setPayMethod("card")}
                    style={{
                      padding: "8px", borderRadius: "8px", fontWeight: 700, fontSize: "12px",
                      cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px",
                      border: `1px solid ${payMethod === "card" ? "#06b6d4" : "rgba(6,182,212,0.2)"}`,
                      background: payMethod === "card" ? "rgba(6,182,212,0.15)" : "transparent",
                      color: payMethod === "card" ? "#06b6d4" : "#94a3b8",
                    }}
                  >
                    <CreditCard size={14} /> Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayMethod("upi")}
                    style={{
                      padding: "8px", borderRadius: "8px", fontWeight: 700, fontSize: "12px",
                      cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px",
                      border: `1px solid ${payMethod === "upi" ? "#06b6d4" : "rgba(6,182,212,0.2)"}`,
                      background: payMethod === "upi" ? "rgba(6,182,212,0.15)" : "transparent",
                      color: payMethod === "upi" ? "#06b6d4" : "#94a3b8",
                    }}
                  >
                    <Building2 size={14} /> UPI
                  </button>
                </div>
              </div>

              {/* Name */}
              <div>
                <label style={labelStyle}>Cardholder / Payer Name</label>
                <input type="text" value={form.sender_name} required
                  onChange={(e) => setForm({ ...form, sender_name: e.target.value })}
                  style={{ ...inputStyle, marginTop: "4px" }} />
              </div>

              {/* Card Mode */}
              {payMethod === "card" && (
                <>
                  <div>
                    <label style={labelStyle}>Card Number</label>
                    <input type="text" value={form.card_number} required
                      onChange={(e) => setForm({ ...form, card_number: e.target.value })}
                      style={{ ...inputStyle, marginTop: "4px", fontFamily: "monospace" }} />
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                    <div>
                      <label style={labelStyle}>Expiry (MM/YY)</label>
                      <input type="text" value={form.expiry} required
                        onChange={(e) => setForm({ ...form, expiry: e.target.value })}
                        style={{ ...inputStyle, marginTop: "4px", fontFamily: "monospace" }} />
                    </div>
                    <div>
                      <label style={labelStyle}>CVV</label>
                      <input type="password" maxLength={4} value={form.cvv} required
                        onChange={(e) => setForm({ ...form, cvv: e.target.value })}
                        style={{ ...inputStyle, marginTop: "4px", fontFamily: "monospace" }} />
                    </div>
                  </div>
                </>
              )}

              {/* UPI Mode */}
              {payMethod === "upi" && (
                <div>
                  <label style={labelStyle}>VPA / UPI ID</label>
                  <input type="text" value={form.upi_id} required
                    onChange={(e) => setForm({ ...form, upi_id: e.target.value })}
                    style={{ ...inputStyle, marginTop: "4px" }} />
                </div>
              )}

              {/* Amount */}
              <div>
                <label style={labelStyle}>Amount (₹)</label>
                <input type="number" value={form.amount} required min="1"
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  style={{ ...inputStyle, marginTop: "4px" }} />
              </div>

              {error && (
                <p style={{ color: "#ef4444", fontSize: "12px", marginTop: "4px" }}>⚠ {error}</p>
              )}

              <button type="submit" disabled={loading} className="btn-primary"
                style={{ width: "100%", padding: "12px", marginTop: "8px", borderRadius: "10px" }}>
                {loading ? (
                  <><Loader2 size={16} style={{ animation: "spin 0.7s linear infinite" }} /> Encrypting Payload...</>
                ) : (
                  <><Zap size={16} /> Pay ₹{parseFloat(form.amount || "0").toLocaleString("en-IN")} Now <ArrowRight size={16} /></>
                )}
              </button>
            </form>
          </div>
        ) : (
          /* Success Screen */
          <div style={{ background: "rgba(15, 22, 41, 0.9)", border: "1px solid rgba(34, 197, 94, 0.3)", borderRadius: "16px", padding: "32px", textAlign: "center" }}>
            <CheckCircle size={48} color="#22c55e" style={{ margin: "0 auto 16px" }} />
            <h3 style={{ fontSize: "20px", fontWeight: 800, color: "#22c55e", marginBottom: "8px" }}>
              Payment Transmitted!
            </h3>
            <p style={{ fontSize: "13px", color: "#94a3b8", lineHeight: "1.6", marginBottom: "20px" }}>
              Your transaction payload has been encrypted and transmitted over the network. Look at the laptop screen to see wire interception live!
            </p>
            <button onClick={handleReset} className="btn-outline" style={{ width: "100%", padding: "10px" }}>
              <RefreshCw size={14} /> Send Another Payment
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
