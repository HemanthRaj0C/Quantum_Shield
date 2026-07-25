"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";
import {
  Lock,
  Shield,
  Zap,
  AlertTriangle,
  CheckCircle,
  Eye,
  EyeOff,
  ArrowRight,
  Loader,
  RefreshCw,
  Layers,
} from "lucide-react";

/* ─── Types ─────────────────────────────────────────────────────────────── */
type Mode = "classical" | "hybrid" | "quantum_safe";

interface PaymentForm {
  sender_name: string;
  sender_account: string;
  receiver_name: string;
  receiver_account: string;
  amount: string;
  bank: string;
  transaction_type: string;
  mode: Mode;
}

/* ─── Constants ─────────────────────────────────────────────────────────── */
const MODES: { id: Mode; label: string; icon: typeof Lock; color: string; desc: string }[] = [
  {
    id: "classical",
    label: "RSA-2048",
    icon: AlertTriangle,
    color: "#ef4444",
    desc: "Current standard — quantum vulnerable",
  },
  {
    id: "hybrid",
    label: "Hybrid Mode",
    icon: Layers,
    color: "#f97316",
    desc: "RSA + Kyber — NIST migration strategy",
  },
  {
    id: "quantum_safe",
    label: "Kyber-768",
    icon: Shield,
    color: "#22c55e",
    desc: "NIST FIPS 203 — quantum safe",
  },
];

const BANKS = ["SBI", "HDFC", "ICICI", "Axis", "PNB", "Kotak", "Yes Bank", "Canara"];
const TX_TYPES = ["UPI", "NEFT", "IMPS", "RTGS"];

const DEFAULT_FORM: PaymentForm = {
  sender_name: "Aarav Sharma",
  sender_account: "482910384712",
  receiver_name: "Priya Patel",
  receiver_account: "918273645019",
  amount: "4500",
  bank: "SBI",
  transaction_type: "UPI",
  mode: "classical",
};

/* ─── Helpers ────────────────────────────────────────────────────────────── */
function verdictStyle(color: string): React.CSSProperties {
  return {
    padding: "20px 24px",
    borderRadius: "12px",
    background: `${color}12`,
    border: `1px solid ${color}44`,
  };
}

/* ─── Component ─────────────────────────────────────────────────────────── */
export default function GatewayPage() {
  const [form, setForm] = useState<PaymentForm>(DEFAULT_FORM);
  const [loading, setLoading] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [showAccountNums, setShowAccountNums] = useState(false);
  const [step, setStep] = useState(0); // animation step

  const selectedMode = MODES.find((m) => m.id === form.mode)!;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    setError(null);
    setStep(0);

    try {
      // Animate steps
      const steps = [1, 2, 3];
      for (const s of steps) {
        await new Promise((r) => setTimeout(r, 400));
        setStep(s);
      }

      const res = await fetch("/api/gateway/pay", {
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
      const data = await res.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect to backend. Is Flask running?");
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setResult(null);
    setError(null);
    setStep(0);
  }

  const verdictColor =
    result?.attacker?.verdict_color === "red"
      ? "#ef4444"
      : result?.attacker?.verdict_color === "green"
      ? "#22c55e"
      : "#f97316";

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-base)" }}>
      <Navbar />

      {/* ── Page header ─────────────────────────────────────────────── */}
      <div
        style={{
          maxWidth: "1280px",
          margin: "0 auto",
          padding: "48px 24px 32px",
        }}
      >
        <div className="badge badge-cyan" style={{ marginBottom: "16px" }}>
          <Lock size={12} />
          Live Payment Demo
        </div>
        <h1 style={{ fontSize: "clamp(28px, 4vw, 44px)", marginBottom: "12px" }}>
          Payment Gateway Simulator
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "16px", maxWidth: "560px" }}>
          Send a real UPI transaction and watch what a quantum attacker sees in real time.
          Switch between RSA-2048, Hybrid, and Kyber-768.
        </p>
      </div>

      {/* ── Main split-screen ────────────────────────────────────────── */}
      <div
        style={{
          maxWidth: "1280px",
          margin: "0 auto",
          padding: "0 24px 60px",
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "24px",
          alignItems: "start",
        }}
      >
        {/* ═══ LEFT — Payment Form ════════════════════════════════════ */}
        <div className="glass" style={{ padding: "32px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "28px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                background: "linear-gradient(135deg, #06b6d4, #0891b2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Lock size={20} color="#020817" />
            </div>
            <div>
              <h2 style={{ fontSize: "18px", fontWeight: 700 }}>UPI Payment</h2>
              <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                Powered by QuantumShield
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            {/* Mode Selector */}
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "10px" }}>
                Encryption Mode
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
                {MODES.map((m) => {
                  const Icon = m.icon;
                  const active = form.mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => { setForm({ ...form, mode: m.id }); reset(); }}
                      style={{
                        padding: "12px 8px",
                        borderRadius: "10px",
                        border: `1px solid ${active ? m.color + "66" : "var(--border)"}`,
                        background: active ? `${m.color}15` : "transparent",
                        cursor: "pointer",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: "6px",
                        transition: "all 0.2s ease",
                      }}
                    >
                      <Icon size={18} color={active ? m.color : "var(--text-muted)"} />
                      <span style={{ fontSize: "11px", fontWeight: 700, color: active ? m.color : "var(--text-muted)" }}>
                        {m.label}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "8px" }}>
                {selectedMode.desc}
              </p>
            </div>

            {/* Sender */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <Field
                label="Sender Name"
                value={form.sender_name}
                onChange={(v) => setForm({ ...form, sender_name: v })}
              />
              <Field
                label="Sender Account"
                value={showAccountNums ? form.sender_account : "••••••" + form.sender_account.slice(-4)}
                onChange={(v) => setForm({ ...form, sender_account: v })}
                readOnly={!showAccountNums}
              />
            </div>

            {/* Receiver */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <Field
                label="Receiver Name"
                value={form.receiver_name}
                onChange={(v) => setForm({ ...form, receiver_name: v })}
              />
              <Field
                label="Receiver Account"
                value={showAccountNums ? form.receiver_account : "••••••" + form.receiver_account.slice(-4)}
                onChange={(v) => setForm({ ...form, receiver_account: v })}
                readOnly={!showAccountNums}
              />
            </div>

            {/* Amount + Bank + Type */}
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: "12px" }}>
              <div>
                <label style={labelStyle}>Amount (₹)</label>
                <input
                  type="number"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  min="1"
                  required
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Bank</label>
                <select
                  value={form.bank}
                  onChange={(e) => setForm({ ...form, bank: e.target.value })}
                  style={inputStyle}
                >
                  {BANKS.map((b) => <option key={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Type</label>
                <select
                  value={form.transaction_type}
                  onChange={(e) => setForm({ ...form, transaction_type: e.target.value })}
                  style={inputStyle}
                >
                  {TX_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
            </div>

            {/* Toggle accounts */}
            <button
              type="button"
              onClick={() => setShowAccountNums(!showAccountNums)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                background: "none",
                border: "none",
                color: "var(--text-muted)",
                cursor: "pointer",
                fontSize: "12px",
                padding: 0,
              }}
            >
              {showAccountNums ? <EyeOff size={14} /> : <Eye size={14} />}
              {showAccountNums ? "Hide" : "Show"} account numbers
            </button>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary"
              style={{ width: "100%", marginTop: "4px" }}
            >
              {loading ? (
                <>
                  <span className="spinner" style={{ width: "18px", height: "18px", borderWidth: "2px" }} />
                  Processing...
                </>
              ) : (
                <>
                  <Zap size={18} />
                  Send ₹{parseFloat(form.amount || "0").toLocaleString("en-IN")} via {form.transaction_type}
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          {/* Processing steps */}
          {loading && (
            <div style={{ marginTop: "20px", display: "flex", flexDirection: "column", gap: "8px" }}>
              {[
                "Serializing transaction payload...",
                `Encrypting with ${selectedMode.label}...`,
                "Transmitting to bank server...",
              ].map((s, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    fontSize: "13px",
                    color: step > i ? "#22c55e" : step === i ? "var(--cyan)" : "var(--text-muted)",
                    transition: "color 0.3s",
                  }}
                >
                  {step > i ? (
                    <CheckCircle size={14} color="#22c55e" />
                  ) : step === i ? (
                    <span className="spinner" style={{ width: "14px", height: "14px", borderWidth: "2px" }} />
                  ) : (
                    <div style={{ width: "14px", height: "14px", borderRadius: "50%", border: "1px solid var(--border)" }} />
                  )}
                  {s}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ═══ RIGHT — Attacker View ══════════════════════════════════ */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>

          {/* Error */}
          {error && (
            <div style={{ padding: "20px", borderRadius: "12px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)" }}>
              <p style={{ color: "#ef4444", fontSize: "14px" }}>⚠ {error}</p>
              <p style={{ color: "var(--text-muted)", fontSize: "12px", marginTop: "6px" }}>
                Make sure Flask is running: <code style={{ color: "var(--cyan)" }}>cd backend && python app.py</code>
              </p>
            </div>
          )}

          {/* Idle state */}
          {!result && !loading && !error && (
            <div
              className="glass"
              style={{ padding: "48px 32px", textAlign: "center", color: "var(--text-muted)" }}
            >
              <Eye size={40} style={{ margin: "0 auto 16px", opacity: 0.3 }} />
              <p style={{ fontSize: "16px", marginBottom: "8px" }}>Attacker&apos;s View</p>
              <p style={{ fontSize: "13px" }}>
                Submit a transaction to see what a quantum attacker intercepts.
              </p>
            </div>
          )}

          {/* Results */}
          {result && (
            <>
              {/* Payment confirmed */}
              <div
                className="glass"
                style={{ padding: "20px 24px", display: "flex", justifyContent: "space-between", alignItems: "center" }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <CheckCircle size={20} color="#22c55e" />
                  <div>
                    <p style={{ fontWeight: 700, fontSize: "15px" }}>Payment Successful</p>
                    <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                      {result.encryption_algorithm} · {result.encryption_time_ms ?? result.total_encryption_time_ms}ms
                    </p>
                  </div>
                </div>
                <button onClick={reset} className="btn-outline" style={{ padding: "8px 14px", fontSize: "13px" }}>
                  <RefreshCw size={14} /> Reset
                </button>
              </div>

              {/* Encrypted packet */}
              <div className="glass" style={{ padding: "20px 24px" }}>
                <p style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "8px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  Intercepted Packet (encrypted)
                </p>
                <div className="hex-block">
                  {result.encrypted_packet}
                </div>
                <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "8px" }}>
                  This is what an attacker sees on the wire — ciphertext, unreadable without the private key.
                </p>
              </div>

              {/* Hybrid layers if applicable */}
              {result.encryption_layers && (
                <div className="glass" style={{ padding: "20px 24px" }}>
                  <p style={{ fontSize: "12px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-muted)", marginBottom: "12px" }}>
                    Encryption Layers (Hybrid Mode)
                  </p>
                  {Object.values(result.encryption_layers).map((layer: unknown) => {
                    const l = layer as { algorithm: string; role: string; time_ms: number; status: string; status_color: string };
                    const lColor = l.status_color === "red" ? "#ef4444" : "#22c55e";
                    return (
                      <div key={l.algorithm} style={{ marginBottom: "12px", padding: "12px", borderRadius: "8px", background: `${lColor}0d`, border: `1px solid ${lColor}33` }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontWeight: 600, fontSize: "14px" }}>{l.algorithm}</span>
                          <span style={{ fontSize: "12px", color: lColor, fontWeight: 600 }}>{l.status}</span>
                        </div>
                        <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "4px" }}>
                          {l.role} · {l.time_ms}ms
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Attacker verdict */}
              <div style={verdictStyle(verdictColor)}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "12px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    {result.attacker.attack_success ? (
                      <AlertTriangle size={22} color="#ef4444" />
                    ) : (
                      <Shield size={22} color={verdictColor} />
                    )}
                    <div>
                      <p style={{ fontWeight: 800, fontSize: "15px", color: verdictColor }}>
                        ATTACKER VIEW
                      </p>
                      <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                        Shor&apos;s Algorithm · Quantum Computer
                      </p>
                    </div>
                  </div>
                  <span
                    className="badge"
                    style={{ background: `${verdictColor}20`, color: verdictColor, border: `1px solid ${verdictColor}44` }}
                  >
                    {result.attacker.verdict}
                  </span>
                </div>

                <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: "1.6", marginBottom: "14px" }}>
                  {result.attacker.message}
                </p>

                {/* Decrypted data if cracked */}
                {result.attacker.decrypted_data && (
                  <div
                    style={{
                      padding: "14px",
                      borderRadius: "8px",
                      background: "rgba(239,68,68,0.1)",
                      border: "1px solid rgba(239,68,68,0.3)",
                      marginBottom: "12px",
                    }}
                  >
                    <p style={{ fontSize: "12px", fontWeight: 700, color: "#ef4444", marginBottom: "10px", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                      ⚠ Attacker recovered your data:
                    </p>
                    {Object.entries(result.attacker.decrypted_data).map(([k, v]) => (
                      <div
                        key={k}
                        style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", padding: "4px 0", borderBottom: "1px solid rgba(239,68,68,0.1)" }}
                      >
                        <span style={{ color: "var(--text-muted)", textTransform: "capitalize" }}>
                          {k.replace(/_/g, " ")}
                        </span>
                        <span style={{ color: "#ef4444", fontWeight: 600 }}>{String(v)}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* No data if safe */}
                {!result.attacker.decrypted_data && (
                  <div
                    style={{
                      padding: "14px",
                      borderRadius: "8px",
                      background: "rgba(34,197,94,0.08)",
                      border: "1px solid rgba(34,197,94,0.25)",
                    }}
                  >
                    <p style={{ fontSize: "13px", color: "#22c55e", fontWeight: 600, textAlign: "center" }}>
                      🛡 Transaction data inaccessible — encryption held
                    </p>
                  </div>
                )}

                {/* Hybrid step list */}
                {result.attacker.steps && (
                  <div style={{ marginTop: "14px" }}>
                    <p style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "10px" }}>
                      Attack Steps
                    </p>
                    {result.attacker.steps.map((s: { step: number; label: string; detail: string; status: string; layer?: string }) => {
                      const sc =
                        s.status === "cracked" ? "#ef4444"
                        : s.status === "safe" || s.status === "failed" ? "#22c55e"
                        : "#06b6d4";
                      return (
                        <div key={s.step} style={{ display: "flex", gap: "10px", marginBottom: "8px", alignItems: "flex-start" }}>
                          <div style={{ width: "20px", height: "20px", borderRadius: "50%", background: `${sc}22`, border: `1px solid ${sc}55`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: "1px" }}>
                            <span style={{ fontSize: "10px", fontWeight: 700, color: sc }}>{s.step}</span>
                          </div>
                          <div>
                            <p style={{ fontSize: "12px", fontWeight: 600, color: sc }}>{s.label}</p>
                            <p style={{ fontSize: "11px", color: "var(--text-muted)", lineHeight: "1.5" }}>{s.detail}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* NIST ref if hybrid */}
              {result.nist_reference && (
                <div style={{ padding: "12px 16px", borderRadius: "8px", background: "rgba(6,182,212,0.06)", border: "1px solid rgba(6,182,212,0.15)" }}>
                  <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                    📋 <span style={{ color: "var(--cyan)" }}>{result.nist_reference}</span>
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ── Mode explainer strip ─────────────────────────────────────── */}
      <div style={{ borderTop: "1px solid var(--border)", padding: "32px 24px" }}>
        <div
          style={{
            maxWidth: "1280px",
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: "16px",
          }}
        >
          {MODES.map((m) => {
            const Icon = m.icon;
            const active = form.mode === m.id;
            return (
              <div
                key={m.id}
                onClick={() => { setForm({ ...form, mode: m.id }); reset(); }}
                style={{
                  padding: "20px",
                  borderRadius: "12px",
                  border: `1px solid ${active ? m.color + "55" : "var(--border)"}`,
                  background: active ? `${m.color}0d` : "transparent",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
              >
                <Icon size={20} color={m.color} style={{ marginBottom: "8px" }} />
                <p style={{ fontWeight: 700, fontSize: "14px", color: m.color, marginBottom: "6px" }}>
                  {m.label}
                </p>
                <p style={{ fontSize: "12px", color: "var(--text-secondary)", lineHeight: "1.5" }}>
                  {m.id === "classical"
                    ? "RSA-2048 encrypts the transaction. Shor's Algorithm recovers the private key. Full transaction data exposed to attacker."
                    : m.id === "hybrid"
                    ? "Both RSA-2048 and Kyber-768 run simultaneously. RSA layer cracked — but Kyber layer protects the data. NIST SP 800-227 recommended approach."
                    : "CRYSTALS-Kyber-768 (FIPS 203) encrypts the transaction. Shor's has no periodic structure to exploit. Attacker gets nothing."}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .gateway-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}

/* ─── Sub-components ────────────────────────────────────────────────────── */
const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: "12px",
  fontWeight: 600,
  color: "var(--text-muted)",
  textTransform: "uppercase",
  letterSpacing: "0.06em",
  marginBottom: "6px",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 14px",
  borderRadius: "10px",
  border: "1px solid var(--border)",
  background: "rgba(255,255,255,0.03)",
  color: "var(--text-primary)",
  fontSize: "14px",
  outline: "none",
  transition: "border-color 0.2s",
};

function Field({
  label,
  value,
  onChange,
  readOnly,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  readOnly?: boolean;
}) {
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        readOnly={readOnly}
        style={{
          ...inputStyle,
          fontFamily: readOnly ? "monospace" : "inherit",
          color: readOnly ? "var(--text-muted)" : "var(--text-primary)",
        }}
      />
    </div>
  );
}
