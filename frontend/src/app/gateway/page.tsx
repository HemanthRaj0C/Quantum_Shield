"use client";

import { useState, useRef } from "react";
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
  Loader2,
  RefreshCw,
  Layers,
  Wifi,
  Server,
  Radio,
  Skull,
  FileText,
  ShieldAlert,
  ShieldCheck,
  Search,
  Cpu,
  Key,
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
const MODES: { id: Mode; label: string; color: string; desc: string }[] = [
  { id: "classical",    label: "RSA-2048",    color: "#ef4444", desc: "Current standard — quantum vulnerable" },
  { id: "hybrid",       label: "Hybrid Mode", color: "#f97316", desc: "RSA + Kyber — NIST migration strategy" },
  { id: "quantum_safe", label: "Kyber-768",   color: "#22c55e", desc: "NIST FIPS 203 — quantum safe" },
];

const BANKS  = ["SBI", "HDFC", "ICICI", "Axis", "PNB", "Kotak", "Yes Bank", "Canara"];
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

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getInterceptedPacket(result: any): string {
  if (result?.encrypted_packet) return result.encrypted_packet;
  if (result?.encryption_layers?.layer_1?.encrypted_packet)
    return result.encryption_layers.layer_1.encrypted_packet;
  return "7273957d819c04bccb0cff7deb4431b04314d8787dea66f562ae83e58bf8feb208f4050e98ebea10f829";
}

function getNetworkStepLabels(mode: Mode): string[] {
  const algoLabel =
    mode === "classical"    ? "RSA-2048"
    : mode === "hybrid"     ? "RSA-2048 + Kyber-768"
    : "CRYSTALS-Kyber-768";

  return [
    "Establishing NPCI secure channel...",
    "Verifying sender UPI ID @sbi...",
    "Authenticating beneficiary account...",
    `Encrypting payload with ${algoLabel}...`,
    "Transmitting encrypted packet via bank gateway...",
    "Bank server processing transaction...",
  ];
}

function generateTxnId(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  return "UPI" + Array.from({ length: 12 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

const labelStyle: React.CSSProperties = {
  display: "block", fontSize: "12px", fontWeight: 600,
  color: "var(--text-muted)", textTransform: "uppercase",
  letterSpacing: "0.06em",
};

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "10px 14px", borderRadius: "10px",
  border: "1px solid var(--border)", background: "rgba(255,255,255,0.03)",
  color: "var(--text-primary)", fontSize: "14px", outline: "none",
};

export default function GatewayPage() {
  const [form, setForm]                 = useState<PaymentForm>(DEFAULT_FORM);
  const [loading, setLoading]           = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [result, setResult]             = useState<any>(null);
  const [error, setError]               = useState<string | null>(null);
  const [showAccounts, setShowAccounts] = useState(false);

  const [networkStep, setNetworkStep]   = useState(-1);
  const [txnId, setTxnId]               = useState("");

  /* ── Interactive Attacker Steps State (Buttons 1..4) ──────────────────── */
  const [attackerActive, setAttackerActive]     = useState(false);
  const [step1Done, setStep1Done]               = useState(false);
  const [step1Loading, setStep1Loading]         = useState(false);
  
  const [step2Done, setStep2Done]               = useState(false);
  const [step2Loading, setStep2Loading]         = useState(false);

  const [step3Done, setStep3Done]               = useState(false);
  const [step3Loading, setStep3Loading]         = useState(false);
  const [shorProgress, setShorProgress]         = useState(0);

  const [step4Done, setStep4Done]               = useState(false);
  const [step4Loading, setStep4Loading]         = useState(false);

  const attackerRef = useRef<HTMLDivElement>(null);

  const selectedMode = MODES.find((m) => m.id === form.mode)!;
  const networkStepLabels = getNetworkStepLabels(form.mode);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    setError(null);
    setNetworkStep(0);
    setTxnId(generateTxnId());

    // Reset attacker states
    setAttackerActive(false);
    setStep1Done(false);
    setStep1Loading(false);
    setStep2Done(false);
    setStep2Loading(false);
    setStep3Done(false);
    setStep3Loading(false);
    setShorProgress(0);
    setStep4Done(false);
    setStep4Loading(false);

    try {
      const stepDurations = [350, 380, 320, 450, 300, 350];

      const apiPromise = fetch("/api/gateway/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          amount: parseFloat(form.amount),
          timestamp: new Date().toISOString(),
          status: "completed",
        }),
      }).then((r) => {
        if (!r.ok) throw new Error(`Server error: ${r.status}`);
        return r.json();
      });

      for (let i = 0; i < stepDurations.length; i++) {
        setNetworkStep(i);
        await new Promise((r) => setTimeout(r, stepDurations[i]));
      }
      setNetworkStep(stepDurations.length);

      const data = await apiPromise;
      setResult(data);
      setLoading(false);
      setAttackerActive(true);

      setTimeout(() => attackerRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 200);

    } catch (err) {
      setLoading(false);
      setError(err instanceof Error ? err.message : "Failed to connect to backend.");
    }
  }

  /* ── Interactive Attacker Button Actions ──────────────────────────────── */

  async function handleStep1_Intercept() {
    setStep1Loading(true);
    await new Promise((r) => setTimeout(r, 1200));
    setStep1Loading(false);
    setStep1Done(true);
  }

  async function handleStep2_Analyse() {
    setStep2Loading(true);
    await new Promise((r) => setTimeout(r, 900));
    setStep2Loading(false);
    setStep2Done(true);
  }

  async function handleStep3_Shor() {
    setStep3Loading(true);
    setShorProgress(15);
    await new Promise((r) => setTimeout(r, 600));
    setShorProgress(45);
    await new Promise((r) => setTimeout(r, 800));
    setShorProgress(80);
    await new Promise((r) => setTimeout(r, 700));
    setShorProgress(100);
    setStep3Loading(false);
    setStep3Done(true);
  }

  async function handleStep4_Decrypt() {
    setStep4Loading(true);
    await new Promise((r) => setTimeout(r, 1000));
    setStep4Loading(false);
    setStep4Done(true);
  }

  function resetAll() {
    setResult(null);
    setError(null);
    setNetworkStep(-1);
    setTxnId("");
    setAttackerActive(false);
    setStep1Done(false);
    setStep1Loading(false);
    setStep2Done(false);
    setStep2Loading(false);
    setStep3Done(false);
    setStep3Loading(false);
    setShorProgress(0);
    setStep4Done(false);
    setStep4Loading(false);
  }

  const interceptedPacket = result ? getInterceptedPacket(result) : "";

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-base)" }}>
      <Navbar />

      {/* Header */}
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "48px 24px 32px" }}>
        <div className="badge badge-cyan" style={{ marginBottom: "16px" }}>
          <Lock size={12} /> Interactive Payment Gateway & Attack Lab
        </div>
        <h1 style={{ fontSize: "clamp(28px, 4vw, 44px)", marginBottom: "12px" }}>
          UPI Payment Gateway Simulator
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "16px", maxWidth: "600px" }}>
          Transmit a synthetic UPI payload, then execute the 4-step quantum interception protocol step-by-step from the attacker&apos;s control panel.
        </p>
      </div>

      {/* Split layout */}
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
        {/* LEFT — Payment Form */}
        <div className="glass" style={{ padding: "32px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "28px" }}>
            <div style={{ width: "40px", height: "40px", borderRadius: "10px", background: "linear-gradient(135deg, #06b6d4, #0891b2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Lock size={20} color="#020817" />
            </div>
            <div>
              <h2 style={{ fontSize: "18px", fontWeight: 700 }}>UPI Payment Gateway</h2>
              <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>Powered by QuantumShield · NPCI</p>
            </div>
            {txnId && (
              <span style={{ marginLeft: "auto", fontFamily: "monospace", fontSize: "11px", color: "var(--text-muted)", background: "rgba(255,255,255,0.04)", padding: "4px 8px", borderRadius: "6px" }}>
                {txnId}
              </span>
            )}
          </div>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            {/* Mode selector */}
            <div>
              <label style={labelStyle}>Encryption Mode</label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px", marginTop: "6px" }}>
                {MODES.map((m) => {
                  const active = form.mode === m.id;
                  const Icon = m.id === "classical" ? AlertTriangle : m.id === "hybrid" ? Layers : Shield;
                  return (
                    <button key={m.id} type="button"
                      onClick={() => { setForm({ ...form, mode: m.id }); resetAll(); }}
                      style={{
                        padding: "12px 8px", borderRadius: "10px", cursor: "pointer",
                        border: `1px solid ${active ? m.color + "66" : "var(--border)"}`,
                        background: active ? `${m.color}15` : "transparent",
                        display: "flex", flexDirection: "column", alignItems: "center", gap: "6px",
                        transition: "all 0.2s",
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
              <div>
                <label style={labelStyle}>Sender Name</label>
                <input type="text" value={form.sender_name}
                  onChange={(e) => setForm({ ...form, sender_name: e.target.value })}
                  style={{ ...inputStyle, marginTop: "6px" }} />
              </div>
              <div>
                <label style={labelStyle}>Sender Account</label>
                <input type="text"
                  value={showAccounts ? form.sender_account : "••••••" + form.sender_account.slice(-4)}
                  readOnly={!showAccounts}
                  onChange={(e) => setForm({ ...form, sender_account: e.target.value })}
                  style={{ ...inputStyle, marginTop: "6px", fontFamily: "monospace", color: !showAccounts ? "var(--text-muted)" : "var(--text-primary)" }} />
              </div>
            </div>

            {/* Receiver */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={labelStyle}>Receiver Name</label>
                <input type="text" value={form.receiver_name}
                  onChange={(e) => setForm({ ...form, receiver_name: e.target.value })}
                  style={{ ...inputStyle, marginTop: "6px" }} />
              </div>
              <div>
                <label style={labelStyle}>Receiver Account</label>
                <input type="text"
                  value={showAccounts ? form.receiver_account : "••••••" + form.receiver_account.slice(-4)}
                  readOnly={!showAccounts}
                  onChange={(e) => setForm({ ...form, receiver_account: e.target.value })}
                  style={{ ...inputStyle, marginTop: "6px", fontFamily: "monospace", color: !showAccounts ? "var(--text-muted)" : "var(--text-primary)" }} />
              </div>
            </div>

            {/* Amount, Bank, Type */}
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: "12px" }}>
              <div>
                <label style={labelStyle}>Amount (₹)</label>
                <input type="number" value={form.amount} min="1" required
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  style={{ ...inputStyle, marginTop: "6px" }} />
              </div>
              <div>
                <label style={labelStyle}>Bank</label>
                <select value={form.bank} onChange={(e) => setForm({ ...form, bank: e.target.value })} style={{ ...inputStyle, marginTop: "6px" }}>
                  {BANKS.map((b) => <option key={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Type</label>
                <select value={form.transaction_type} onChange={(e) => setForm({ ...form, transaction_type: e.target.value })} style={{ ...inputStyle, marginTop: "6px" }}>
                  {TX_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
            </div>

            {/* Toggle accounts */}
            <button type="button" onClick={() => setShowAccounts(!showAccounts)}
              style={{ display: "flex", alignItems: "center", gap: "6px", background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "12px", padding: 0 }}>
              {showAccounts ? <EyeOff size={14} /> : <Eye size={14} />}
              {showAccounts ? "Hide" : "Show"} account numbers
            </button>

            {/* Submit */}
            <button type="submit" disabled={loading} className="btn-primary"
              style={{ width: "100%", marginTop: "4px", position: "relative", overflow: "hidden" }}>
              {loading ? (
                <><Loader2 size={18} style={{ animation: "spin 0.7s linear infinite" }} /> Transmitting Payload...</>
              ) : (
                <><Zap size={18} /> Transmit ₹{parseFloat(form.amount || "0").toLocaleString("en-IN")} via {form.transaction_type} <ArrowRight size={18} /></>
              )}
            </button>
          </form>

          {/* Network Activity steps */}
          {(loading || (networkStep >= 0 && result)) && (
            <div style={{ marginTop: "20px", padding: "16px", borderRadius: "12px", background: "rgba(6,182,212,0.05)", border: "1px solid rgba(6,182,212,0.1)" }}>
              <p style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "10px" }}>
                UPI Network Activity Log
              </p>
              {networkStepLabels.map((lbl, i) => {
                const done    = networkStep > i;
                const current = networkStep === i && loading;
                const pending = networkStep < i;
                const IconComp = i === 0 ? Wifi : i === 1 ? Server : i === 2 ? CheckCircle : i === 3 ? Lock : i === 4 ? Radio : Server;
                return (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "5px 0", opacity: pending ? 0.35 : 1, transition: "opacity 0.3s" }}>
                    <span style={{ color: done ? "#22c55e" : current ? "#06b6d4" : "var(--text-muted)", width: "18px", flexShrink: 0 }}>
                      {done ? <CheckCircle size={14} color="#22c55e" /> : current ? <Loader2 size={14} style={{ animation: "spin 0.7s linear infinite" }} /> : <IconComp size={14} />}
                    </span>
                    <span style={{ fontSize: "12px", color: done ? "#22c55e" : current ? "var(--text-primary)" : "var(--text-muted)" }}>
                      {lbl}
                    </span>
                    {done && <span style={{ marginLeft: "auto", fontSize: "11px", color: "#22c55e" }}>✓</span>}
                  </div>
                );
              })}
              {result && networkStep >= networkStepLabels.length && (
                <div style={{ marginTop: "10px", padding: "8px 12px", borderRadius: "8px", background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.25)", display: "flex", alignItems: "center", gap: "8px" }}>
                  <CheckCircle size={14} color="#22c55e" />
                  <span style={{ fontSize: "12px", color: "#22c55e", fontWeight: 600 }}>
                    Transaction confirmed on NPCI ledger · {result.total_encryption_time_ms ?? result.encryption_time_ms}ms
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT — Attacker Control Panel (BUTTON-DRIVEN WORKFLOW) */}
        <div ref={attackerRef} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>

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
          {!attackerActive && !loading && !error && (
            <div className="glass" style={{ padding: "56px 32px", textAlign: "center", color: "var(--text-muted)" }}>
              <Eye size={44} style={{ margin: "0 auto 16px", opacity: 0.25 }} />
              <p style={{ fontSize: "16px", marginBottom: "8px", fontWeight: 600 }}>Attacker Command Console</p>
              <p style={{ fontSize: "13px", lineHeight: "1.6" }}>
                Transmit a payment payload on the left to activate the interactive 4-step attacker control panel.
              </p>
            </div>
          )}

          {/* ATTACKER INTERACTIVE BUTTON WORKFLOW */}
          {attackerActive && result && (
            <div className="glass fade-up" style={{ padding: "28px", border: "1px solid rgba(239,68,68,0.3)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "20px", paddingBottom: "12px", borderBottom: "1px solid var(--border)" }}>
                <Skull size={20} color="#ef4444" />
                <div>
                  <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#ef4444" }}>Attacker Control Console</h3>
                  <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>Execute Quantum Interception Steps Manually</p>
                </div>
                <span className="badge" style={{ marginLeft: "auto", background: "rgba(239,68,68,0.15)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.3)" }}>
                  Target: {form.mode === "classical" ? "RSA-2048" : form.mode === "hybrid" ? "Hybrid Mode" : "Kyber-768"}
                </span>
              </div>

              {/* ── STEP 1 BUTTON: Intercept Packet ───────────────────────────── */}
              <div style={{ marginBottom: "20px" }}>
                <button
                  onClick={handleStep1_Intercept}
                  disabled={step1Done || step1Loading}
                  style={{
                    width: "100%", justifyContent: "space-between", padding: "12px 16px",
                    borderRadius: "10px", display: "flex", alignItems: "center", cursor: step1Done ? "default" : "pointer",
                    background: step1Done ? "rgba(34,197,94,0.1)" : "rgba(6,182,212,0.1)",
                    border: `1px solid ${step1Done ? "#22c55e66" : "rgba(6,182,212,0.4)"}`,
                    color: step1Done ? "#22c55e" : "#fff",
                    boxShadow: "none",
                    transition: "all 0.2s",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Radio size={16} color={step1Done ? "#22c55e" : "var(--cyan)"} />
                    <span style={{ fontWeight: 700, fontSize: "13px" }}>Step 1: Intercept Packet on Wire</span>
                  </div>
                  {step1Loading ? (
                    <Loader2 size={16} style={{ animation: "spin 0.7s linear infinite" }} />
                  ) : step1Done ? (
                    <span style={{ fontSize: "12px", fontWeight: 700 }}>✓ Captured</span>
                  ) : (
                    <ArrowRight size={16} color="var(--cyan)" />
                  )}
                </button>

                {step1Done && (
                  <div style={{ marginTop: "12px", padding: "14px", borderRadius: "10px", background: "rgba(0,0,0,0.5)", border: "1px solid var(--border)" }}>
                    <p style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "8px" }}>
                      Intercepted Wire Ciphertext (294 Bytes)
                    </p>
                    <div className="hex-block" style={{ fontSize: "11px" }}>
                      {form.mode === "hybrid"
                        ? `[RSA Layer] ${result.encryption_layers?.layer_1?.encrypted_packet ?? ""}\n[Kyber Layer] ${result.encryption_layers?.layer_2?.ciphertext ?? ""}`
                        : interceptedPacket}
                    </div>
                  </div>
                )}
              </div>

              {/* ── STEP 2 BUTTON: Analyse Cipher Structure ───────────────────── */}
              {step1Done && (
                <div style={{ marginBottom: "20px" }}>
                  <button
                    onClick={handleStep2_Analyse}
                    disabled={step2Done || step2Loading}
                    style={{
                      width: "100%", justifyContent: "space-between", padding: "12px 16px",
                      borderRadius: "10px", display: "flex", alignItems: "center", cursor: step2Done ? "default" : "pointer",
                      background: step2Done ? "rgba(34,197,94,0.1)" : "rgba(6,182,212,0.1)",
                      border: `1px solid ${step2Done ? "#22c55e66" : "rgba(6,182,212,0.4)"}`,
                      color: step2Done ? "#22c55e" : "#fff",
                      boxShadow: "none",
                      transition: "all 0.2s",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <Search size={16} color={step2Done ? "#22c55e" : "var(--cyan)"} />
                      <span style={{ fontWeight: 700, fontSize: "13px" }}>Step 2: Analyse Cipher Structure</span>
                    </div>
                    {step2Loading ? (
                      <Loader2 size={16} style={{ animation: "spin 0.7s linear infinite" }} />
                    ) : step2Done ? (
                      <span style={{ fontSize: "12px", fontWeight: 700 }}>✓ Analyzed</span>
                    ) : (
                      <ArrowRight size={16} color="var(--cyan)" />
                    )}
                  </button>

                  {step2Done && (
                    <div style={{ marginTop: "12px", padding: "14px", borderRadius: "10px", background: "rgba(0,0,0,0.4)", border: "1px solid var(--border)" }}>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", fontSize: "12px" }}>
                        <div>
                          <span style={{ color: "var(--text-muted)" }}>Detected Algorithm:</span>
                          <p style={{ fontWeight: 700, color: form.mode === "classical" ? "#ef4444" : "#22c55e" }}>
                            {form.mode === "classical" ? "RSA-2048" : form.mode === "hybrid" ? "Hybrid (RSA + Kyber)" : "CRYSTALS-Kyber-768"}
                          </p>
                        </div>
                        <div>
                          <span style={{ color: "var(--text-muted)" }}>Key Type:</span>
                          <p style={{ fontWeight: 600 }}>{form.mode === "classical" ? "Asymmetric Factoring" : "Lattice KEM (Module-LWE)"}</p>
                        </div>
                        <div>
                          <span style={{ color: "var(--text-muted)" }}>Mathematical Basis:</span>
                          <p style={{ fontWeight: 600 }}>{form.mode === "classical" ? "Integer Factorisation" : "Learning With Errors (LWE)"}</p>
                        </div>
                        <div>
                          <span style={{ color: "var(--text-muted)" }}>Exploitability:</span>
                          <p style={{ fontWeight: 800, color: form.mode === "classical" ? "#ef4444" : "#22c55e" }}>
                            {form.mode === "classical" ? "EXPLOITABLE VIA SHOR'S ⚠️" : "NO EXPLOITABLE PERIOD 🛡️"}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ── STEP 3 BUTTON: Launch Shor's Algorithm ────────────────────── */}
              {step2Done && (
                <div style={{ marginBottom: "20px" }}>
                  <button
                    onClick={handleStep3_Shor}
                    disabled={step3Done || step3Loading}
                    style={{
                      width: "100%", justifyContent: "space-between", padding: "12px 16px",
                      borderRadius: "10px", display: "flex", alignItems: "center", cursor: step3Done ? "default" : "pointer",
                      background: step3Done
                        ? (form.mode === "classical" ? "rgba(239,68,68,0.15)" : "rgba(34,197,94,0.15)")
                        : "linear-gradient(135deg, #06b6d4, #0891b2)",
                      border: step3Done
                        ? `1px solid ${form.mode === "classical" ? "#ef444466" : "#22c55e66"}`
                        : "none",
                      color: step3Done ? (form.mode === "classical" ? "#ef4444" : "#22c55e") : "#020817",
                      boxShadow: step3Done ? "none" : "0 0 16px rgba(6,182,212,0.3)",
                      transition: "all 0.2s",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <Cpu size={16} color={step3Done ? (form.mode === "classical" ? "#ef4444" : "#22c55e") : "#020817"} />
                      <span style={{ fontWeight: 700, fontSize: "13px" }}>Step 3: Launch Shor&apos;s Quantum Algorithm</span>
                    </div>
                    {step3Loading ? (
                      <Loader2 size={16} style={{ animation: "spin 0.7s linear infinite" }} />
                    ) : step3Done ? (
                      <span style={{ fontSize: "12px", fontWeight: 700 }}>{form.mode === "classical" ? "✓ Key Recovered" : "✗ Attack Failed"}</span>
                    ) : (
                      <ArrowRight size={16} color="#020817" />
                    )}
                  </button>

                  {step3Loading && (
                    <div style={{ marginTop: "12px", padding: "12px", borderRadius: "8px", background: "rgba(6,182,212,0.08)", border: "1px solid rgba(6,182,212,0.2)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "6px" }}>
                        <span style={{ color: "var(--cyan)", fontWeight: 600 }}>Executing 8-Qubit Shor Circuit...</span>
                        <span style={{ color: "var(--cyan)", fontWeight: 700 }}>{shorProgress}%</span>
                      </div>
                      <div style={{ height: "6px", borderRadius: "3px", background: "rgba(255,255,255,0.1)" }}>
                        <div style={{ height: "100%", width: `${shorProgress}%`, borderRadius: "3px", background: "var(--cyan)", transition: "width 0.4s ease" }} />
                      </div>
                    </div>
                  )}

                  {step3Done && (
                    <div style={{ marginTop: "12px", padding: "14px", borderRadius: "10px", background: form.mode === "classical" ? "rgba(239,68,68,0.12)" : "rgba(34,197,94,0.12)", border: `1px solid ${form.mode === "classical" ? "rgba(239,68,68,0.3)" : "rgba(34,197,94,0.3)"}` }}>
                      {form.mode === "classical" ? (
                        <div style={{ fontSize: "12px", color: "#ef4444", lineHeight: "1.6" }}>
                          <p style={{ fontWeight: 800, marginBottom: "4px" }}>RSA-2048 PRIVATE KEY RECOVERED ✓</p>
                          <p>• Shor&apos;s period finding: r = 4 · Factors found: p = 3, q = 5</p>
                          <p>• Modular inverse calculated → Private key d derived in 3.2 seconds</p>
                        </div>
                      ) : (
                        <div style={{ fontSize: "12px", color: "#22c55e", lineHeight: "1.6" }}>
                          <p style={{ fontWeight: 800, marginBottom: "4px" }}>SHOR&apos;S ALGORITHM FAILED ✗</p>
                          <p>• ERROR: LWE lattice matrix has no periodic structure</p>
                          <p>• Shor&apos;s QFT has no period to exploit → Attack complexity 2¹⁸⁴ operations remaining</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ── STEP 4 BUTTON: Decrypt Payload / Attempt Decrypt ───────────── */}
              {step3Done && (
                <div>
                  <button
                    onClick={handleStep4_Decrypt}
                    disabled={step4Done || step4Loading}
                    style={{
                      width: "100%", justifyContent: "space-between", padding: "12px 16px",
                      borderRadius: "10px", display: "flex", alignItems: "center", cursor: step4Done ? "default" : "pointer",
                      background: form.mode === "classical"
                        ? "linear-gradient(135deg, #ef4444, #dc2626)"
                        : "linear-gradient(135deg, #22c55e, #16a34a)",
                      border: "none",
                      color: "#fff",
                      boxShadow: step4Done ? "none" : `0 0 16px ${form.mode === "classical" ? "rgba(239,68,68,0.3)" : "rgba(34,197,94,0.3)"}`,
                      transition: "all 0.2s",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <Key size={16} />
                      <span style={{ fontWeight: 700, fontSize: "13px" }}>
                        {form.mode === "classical" ? "Step 4: Decrypt Transaction Data" : "Step 4: Attempt Decryption"}
                      </span>
                    </div>
                    {step4Loading ? (
                      <Loader2 size={16} style={{ animation: "spin 0.7s linear infinite" }} />
                    ) : step4Done ? (
                      <span style={{ fontSize: "12px", fontWeight: 700 }}>✓ Complete</span>

                    ) : (
                      <ArrowRight size={16} />
                    )}
                  </button>

                  {step4Done && (
                    <div style={{ marginTop: "16px", animation: "fade-up 0.4s ease both" }}>
                      {result.attacker.decrypted_data ? (
                        <div style={{ padding: "18px", borderRadius: "12px", background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.4)" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
                            <ShieldAlert size={22} color="#ef4444" />
                            <span style={{ fontSize: "14px", fontWeight: 800, color: "#ef4444", textTransform: "uppercase" }}>
                              FULL TRANSACTION COMPROMISED
                            </span>
                          </div>

                          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", fontSize: "13px", marginBottom: "14px" }}>
                            {Object.entries(result.attacker.decrypted_data).map(([k, v]) => (
                              <div key={k} style={{ padding: "6px 10px", borderRadius: "6px", background: "rgba(0,0,0,0.4)" }}>
                                <span style={{ color: "var(--text-muted)", fontSize: "11px", display: "block", textTransform: "capitalize" }}>{k.replace(/_/g, " ")}</span>
                                <span style={{ color: "#ef4444", fontWeight: 700, fontFamily: "monospace" }}>{String(v)}</span>
                              </div>
                            ))}
                          </div>

                          <p style={{ fontSize: "12px", color: "var(--text-secondary)", lineHeight: "1.5" }}>
                            ⚠️ Attacker has recovered the full plaintext payload. Funds can be redirected or replayed.
                          </p>
                        </div>
                      ) : (
                        <div style={{ padding: "18px", borderRadius: "12px", background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.4)", textAlign: "center" }}>
                          <ShieldCheck size={28} color="#22c55e" style={{ margin: "0 auto 8px" }} />
                          <h4 style={{ fontSize: "16px", fontWeight: 800, color: "#22c55e", marginBottom: "4px" }}>
                            DECRYPTION IMPOSSIBLE — QUANTUM SAFE
                          </h4>
                          <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: "1.5" }}>
                            Without the secret key, CRYSTALS-Kyber-768 ciphertext is indistinguishable from random noise.
                          </p>
                        </div>
                      )}

                      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "14px" }}>
                        <button onClick={resetAll} className="btn-outline" style={{ padding: "8px 14px", fontSize: "13px" }}>
                          <RefreshCw size={14} /> Test Another Mode
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
