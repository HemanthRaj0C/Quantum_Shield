"use client";

import { useState, useEffect, useRef } from "react";
import Navbar from "@/components/Navbar";
import {
  Lock, Shield, Zap, AlertTriangle, CheckCircle,
  Eye, EyeOff, ArrowRight, RefreshCw, Layers,
  Wifi, Server, Radio, Skull, Loader2,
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
const MODES = [
  { id: "classical"    as Mode, label: "RSA-2048",    color: "#ef4444", desc: "Current standard — quantum vulnerable" },
  { id: "hybrid"       as Mode, label: "Hybrid Mode", color: "#f97316", desc: "RSA + Kyber — NIST migration strategy" },
  { id: "quantum_safe" as Mode, label: "Kyber-768",   color: "#22c55e", desc: "NIST FIPS 203 — quantum safe" },
];

const BANKS    = ["SBI", "HDFC", "ICICI", "Axis", "PNB", "Kotak", "Yes Bank", "Canara"];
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

const TERMINAL_LINES = [
  "> monitoring 192.168.1.x:443...",
  "> packet captured: ENCRYPTED",
  "> cipher structure analysed",
  "> deploying Shor's circuit...",
  "> quantum processor active...",
];

const INTERCEPT_STEPS = [
  "📡 Monitoring network traffic...",
  "🎯 Encrypted packet detected on wire...",
  "🔍 Analysing cipher structure...",
  "⚡ Running Shor's Algorithm...",
  "🖥  Quantum circuit executing...",
];

function getNetworkSteps(mode: Mode) {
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

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getInterceptedPacket(result: any, mode: Mode): string {
  if (mode === "hybrid") {
    const l1 = result.encryption_layers?.layer_1?.encrypted_packet ?? "";
    const l2 = result.encryption_layers?.layer_2?.ciphertext ?? "";
    return `[RSA Layer]\n${l1}\n\n[Kyber Layer]\n${l2}`;
  }
  return result.encrypted_packet ?? "";
}

function makeTxnId() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  return "UPI" + Array.from({ length: 12 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

/* ─── Shared CSS-in-JS styles ────────────────────────────────────────────── */
const labelStyle: React.CSSProperties = {
  display: "block", fontSize: "12px", fontWeight: 600,
  color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.06em",
};
const inputStyle: React.CSSProperties = {
  width: "100%", marginTop: "6px", padding: "10px 14px", borderRadius: "10px",
  border: "1px solid var(--border)", background: "rgba(255,255,255,0.03)",
  color: "var(--text-primary)", fontSize: "14px", outline: "none",
};

/* ─── Main Component ─────────────────────────────────────────────────────── */
export default function GatewayPage() {
  const [form, setForm]         = useState<PaymentForm>(DEFAULT_FORM);
  const [loading, setLoading]   = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [result, setResult]     = useState<any>(null);
  const [error, setError]       = useState<string | null>(null);
  const [showAccounts, setShowAccounts] = useState(false);

  // Network step animation (left panel)
  const [networkStep, setNetworkStep]   = useState(-1);
  // Attacker terminal lines
  const [terminalLines, setTerminalLines] = useState<string[]>([]);
  // Attacker intercept steps (right panel, after result arrives)
  const [interceptStep, setInterceptStep] = useState(-1);
  const [attackerReady, setAttackerReady] = useState(false);

  const [txnId, setTxnId]     = useState("");
  const attackerRef            = useRef<HTMLDivElement>(null);

  const selectedMode = MODES.find((m) => m.id === form.mode)!;

  // Keep terminal ticking while loading (no hooks inside conditions)
  useEffect(() => {
    if (!loading) {
      setTerminalLines([]);
      return;
    }
    setTerminalLines([]);
    let idx = 0;
    const iv = setInterval(() => {
      if (idx < TERMINAL_LINES.length) {
        setTerminalLines((prev) => [...prev, TERMINAL_LINES[idx]]);
        idx++;
      } else {
        clearInterval(iv);
      }
    }, 480);
    return () => clearInterval(iv);
  }, [loading]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    setError(null);
    setNetworkStep(0);
    setInterceptStep(-1);
    setAttackerReady(false);
    setTxnId(makeTxnId());

    const steps = getNetworkSteps(form.mode);

    try {
      // Kick off API call in background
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
        if (!r.ok) throw new Error(`Server error ${r.status} — is Flask running?`);
        return r.json();
      });

      // Animate UPI network steps in sequence
      const stepDurations = [380, 420, 350, 500, 320, 380];
      for (let i = 0; i < steps.length; i++) {
        setNetworkStep(i);
        await new Promise((res) => setTimeout(res, stepDurations[i]));
      }
      setNetworkStep(steps.length);

      const data = await apiPromise;
      setResult(data);
      setLoading(false);

      // Attacker intercept reveal — step by step
      const delays = [0, 600, 1200, 1900, 2700];
      for (let i = 0; i < INTERCEPT_STEPS.length; i++) {
        await new Promise((res) => setTimeout(res, i === 0 ? 300 : delays[i] - delays[i - 1]));
        setInterceptStep(i);
      }
      setAttackerReady(true);
      setTimeout(() => attackerRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 100);

    } catch (err) {
      setLoading(false);
      setError(err instanceof Error ? err.message : "Unknown error");
    }
  }

  function reset() {
    setResult(null);
    setError(null);
    setNetworkStep(-1);
    setInterceptStep(-1);
    setAttackerReady(false);
    setTxnId("");
    setTerminalLines([]);
  }

  const verdictColor =
    result?.attacker?.verdict_color === "red"    ? "#ef4444"
    : result?.attacker?.verdict_color === "green" ? "#22c55e"
    : "#f97316";

  const interceptedPacket = result ? getInterceptedPacket(result, form.mode) : "";
  const networkSteps = getNetworkSteps(form.mode);

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-base)" }}>
      <Navbar />

      {/* Page header */}
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "48px 24px 32px" }}>
        <div className="badge badge-cyan" style={{ marginBottom: "16px" }}>
          <Lock size={12} /> Live Payment Demo
        </div>
        <h1 style={{ fontSize: "clamp(28px,4vw,44px)", marginBottom: "12px" }}>Payment Gateway Simulator</h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "16px", maxWidth: "560px" }}>
          Send a real UPI transaction. Watch what a quantum attacker intercepts on the wire — live.
        </p>
      </div>

      {/* Split layout */}
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "0 24px 60px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px", alignItems: "start" }}>

        {/* ═══ LEFT — Payment Form ═══════════════════════════════════ */}
        <div className="glass" style={{ padding: "32px" }}>
          {/* Header */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "28px" }}>
            <div style={{ width: "40px", height: "40px", borderRadius: "10px", background: "linear-gradient(135deg,#06b6d4,#0891b2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Lock size={20} color="#020817" />
            </div>
            <div>
              <h2 style={{ fontSize: "18px", fontWeight: 700 }}>UPI Payment</h2>
              <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>Powered by QuantumShield · NPCI</p>
            </div>
            {txnId && (
              <span style={{ marginLeft: "auto", fontFamily: "monospace", fontSize: "11px", color: "var(--cyan)", background: "rgba(6,182,212,0.08)", padding: "4px 8px", borderRadius: "6px" }}>
                {txnId}
              </span>
            )}
          </div>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            {/* Mode selector */}
            <div>
              <label style={labelStyle}>Encryption Mode</label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px", marginTop: "8px" }}>
                {MODES.map((m) => {
                  const active = form.mode === m.id;
                  const Icon = m.id === "classical" ? AlertTriangle : m.id === "hybrid" ? Layers : Shield;
                  return (
                    <button key={m.id} type="button"
                      onClick={() => { setForm({ ...form, mode: m.id }); reset(); }}
                      style={{ padding: "12px 8px", borderRadius: "10px", cursor: "pointer", border: `1px solid ${active ? m.color + "66" : "var(--border)"}`, background: active ? `${m.color}15` : "transparent", display: "flex", flexDirection: "column", alignItems: "center", gap: "6px", transition: "all 0.2s" }}>
                      <Icon size={18} color={active ? m.color : "var(--text-muted)"} />
                      <span style={{ fontSize: "11px", fontWeight: 700, color: active ? m.color : "var(--text-muted)" }}>{m.label}</span>
                    </button>
                  );
                })}
              </div>
              <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "8px" }}>{selectedMode.desc}</p>
            </div>

            {/* Sender */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={labelStyle}>Sender Name</label>
                <input style={inputStyle} value={form.sender_name} onChange={(e) => setForm({ ...form, sender_name: e.target.value })} />
              </div>
              <div>
                <label style={labelStyle}>Sender Account</label>
                <input style={{ ...inputStyle, fontFamily: "monospace" }}
                  value={showAccounts ? form.sender_account : "••••••" + form.sender_account.slice(-4)}
                  readOnly={!showAccounts}
                  onChange={(e) => setForm({ ...form, sender_account: e.target.value })} />
              </div>
            </div>

            {/* Receiver */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={labelStyle}>Receiver Name</label>
                <input style={inputStyle} value={form.receiver_name} onChange={(e) => setForm({ ...form, receiver_name: e.target.value })} />
              </div>
              <div>
                <label style={labelStyle}>Receiver Account</label>
                <input style={{ ...inputStyle, fontFamily: "monospace" }}
                  value={showAccounts ? form.receiver_account : "••••••" + form.receiver_account.slice(-4)}
                  readOnly={!showAccounts}
                  onChange={(e) => setForm({ ...form, receiver_account: e.target.value })} />
              </div>
            </div>

            {/* Amount + Bank + Type */}
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: "12px" }}>
              <div>
                <label style={labelStyle}>Amount (₹)</label>
                <input type="number" min="1" required style={inputStyle} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              </div>
              <div>
                <label style={labelStyle}>Bank</label>
                <select style={inputStyle} value={form.bank} onChange={(e) => setForm({ ...form, bank: e.target.value })}>
                  {BANKS.map((b) => <option key={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Type</label>
                <select style={inputStyle} value={form.transaction_type} onChange={(e) => setForm({ ...form, transaction_type: e.target.value })}>
                  {TX_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
            </div>

            {/* Show accounts toggle */}
            <button type="button" onClick={() => setShowAccounts(!showAccounts)}
              style={{ display: "flex", alignItems: "center", gap: "6px", background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "12px", padding: 0 }}>
              {showAccounts ? <EyeOff size={14} /> : <Eye size={14} />}
              {showAccounts ? "Hide" : "Show"} account numbers
            </button>

            {/* Submit */}
            <button type="submit" disabled={loading} className="btn-primary" style={{ width: "100%", marginTop: "4px" }}>
              {loading
                ? <><Loader2 size={18} style={{ animation: "spin 0.7s linear infinite" }} /> Processing...</>
                : <><Zap size={18} /> Send ₹{parseFloat(form.amount || "0").toLocaleString("en-IN")} via {form.transaction_type} <ArrowRight size={18} /></>
              }
            </button>
          </form>

          {/* UPI Network activity log */}
          {networkStep >= 0 && (
            <div style={{ marginTop: "20px", padding: "16px", borderRadius: "12px", background: "rgba(6,182,212,0.05)", border: "1px solid rgba(6,182,212,0.1)" }}>
              <p style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "10px" }}>UPI Network Activity</p>
              {networkSteps.map((step, i) => {
                const done    = networkStep > i;
                const current = networkStep === i && loading;
                const pending = networkStep < i;
                return (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "5px 0", opacity: pending ? 0.3 : 1, transition: "opacity 0.3s" }}>
                    <span style={{ flexShrink: 0, width: "16px" }}>
                      {done    ? <CheckCircle size={14} color="#22c55e" />
                      : current ? <Loader2 size={14} color="#06b6d4" style={{ animation: "spin 0.7s linear infinite" }} />
                      :           <Wifi size={14} color="var(--text-muted)" />}
                    </span>
                    <span style={{ fontSize: "12px", color: done ? "#22c55e" : current ? "var(--text-primary)" : "var(--text-muted)" }}>{step}</span>
                  </div>
                );
              })}
              {result && networkStep >= networkSteps.length && (
                <div style={{ marginTop: "10px", padding: "8px 12px", borderRadius: "8px", background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.25)", display: "flex", alignItems: "center", gap: "8px" }}>
                  <CheckCircle size={14} color="#22c55e" />
                  <span style={{ fontSize: "12px", color: "#22c55e", fontWeight: 600 }}>
                    Confirmed · {result.total_encryption_time_ms ?? result.encryption_time_ms}ms
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ═══ RIGHT — Attacker View ══════════════════════════════════ */}
        <div ref={attackerRef} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>

          {/* Error */}
          {error && (
            <div style={{ padding: "20px", borderRadius: "12px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)" }}>
              <p style={{ color: "#ef4444", fontWeight: 600, marginBottom: "6px" }}>⚠ {error}</p>
              <p style={{ color: "var(--text-muted)", fontSize: "12px" }}>
                Make sure Flask is running: <code style={{ color: "var(--cyan)" }}>cd backend && python app.py</code>
              </p>
            </div>
          )}

          {/* Idle */}
          {!result && !loading && !error && (
            <div className="glass" style={{ padding: "56px 32px", textAlign: "center", color: "var(--text-muted)" }}>
              <Radio size={44} style={{ margin: "0 auto 16px", opacity: 0.2 }} />
              <p style={{ fontSize: "16px", marginBottom: "8px", fontWeight: 600 }}>Attacker&apos;s View</p>
              <p style={{ fontSize: "13px", lineHeight: "1.6" }}>Submit a transaction to see what a quantum attacker intercepts in real time.</p>
            </div>
          )}

          {/* Attacker terminal — while loading */}
          {loading && terminalLines.length > 0 && (
            <div className="glass" style={{ padding: "20px 24px", border: "1px solid rgba(239,68,68,0.2)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
                <Radio size={16} color="#ef4444" />
                <span style={{ color: "#ef4444", fontWeight: 700, fontSize: "13px" }}>INTERCEPTING TRAFFIC</span>
                <span className="pulse-dot red" style={{ marginLeft: "auto" }} />
              </div>
              <div style={{ fontFamily: "monospace", fontSize: "12px", color: "rgba(239,68,68,0.8)", lineHeight: "1.9" }}>
                {terminalLines.map((line, i) => (
                  <div key={i} style={{ animation: "fade-up 0.3s ease both" }}>{line}</div>
                ))}
                <span style={{ opacity: 0.5 }}>█</span>
              </div>
            </div>
          )}

          {/* Post-result: Intercept steps */}
          {result && interceptStep >= 0 && (
            <div className="glass" style={{ padding: "20px 24px", border: "1px solid rgba(239,68,68,0.2)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
                <Skull size={18} color="#ef4444" />
                <span style={{ fontWeight: 700, color: "#ef4444", fontSize: "13px" }}>QUANTUM ATTACK IN PROGRESS</span>
                {attackerReady && <CheckCircle size={16} color={verdictColor} style={{ marginLeft: "auto" }} />}
              </div>
              {INTERCEPT_STEPS.map((s, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "4px 0", opacity: interceptStep >= i ? 1 : 0.2, transition: "opacity 0.35s ease" }}>
                  <span style={{ fontSize: "13px", color: interceptStep >= i ? "var(--text-secondary)" : "var(--text-muted)" }}>{s}</span>
                  {interceptStep > i && <span style={{ marginLeft: "auto", fontSize: "11px", color: "#22c55e" }}>✓</span>}
                  {interceptStep === i && !attackerReady && (
                    <Loader2 size={12} color="#06b6d4" style={{ marginLeft: "auto", animation: "spin 0.7s linear infinite" }} />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Intercepted packet — shown for ALL modes once attacker is ready */}
          {attackerReady && interceptedPacket && (
            <div className="glass" style={{ padding: "20px 24px" }}>
              <p style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "8px" }}>
                📡 Intercepted Packet (on the wire)
              </p>
              <div className="hex-block">{interceptedPacket}</div>
              <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "8px" }}>
                {form.mode === "hybrid"
                  ? "Two-layer ciphertext — RSA layer and Kyber layer visible. Attacker runs Shor's on each..."
                  : "Raw ciphertext on the wire. Attacker running Shor's Algorithm to recover the private key..."}
              </p>
            </div>
          )}

          {/* Hybrid layers */}
          {attackerReady && result?.encryption_layers && (
            <div className="glass" style={{ padding: "20px 24px" }}>
              <p style={{ fontSize: "12px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-muted)", marginBottom: "12px" }}>
                Encryption Layers (Hybrid Mode)
              </p>
              {(Object.values(result.encryption_layers) as Array<{ algorithm: string; role: string; time_ms: number; status: string; status_color: string }>).map((l) => {
                const lColor = l.status_color === "red" ? "#ef4444" : "#22c55e";
                return (
                  <div key={l.algorithm} style={{ marginBottom: "10px", padding: "12px", borderRadius: "8px", background: `${lColor}0d`, border: `1px solid ${lColor}33` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontWeight: 600, fontSize: "14px" }}>{l.algorithm}</span>
                      <span style={{ fontSize: "12px", color: lColor, fontWeight: 600 }}>{l.status}</span>
                    </div>
                    <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "4px" }}>{l.role} · {l.time_ms}ms</p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Final verdict */}
          {attackerReady && result && (
            <div style={{ padding: "22px 24px", borderRadius: "14px", background: `${verdictColor}0d`, border: `1px solid ${verdictColor}44`, animation: "fade-up 0.5s ease both" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "14px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  {result.attacker.attack_success ? <AlertTriangle size={22} color="#ef4444" /> : <Shield size={22} color={verdictColor} />}
                  <div>
                    <p style={{ fontWeight: 800, fontSize: "15px", color: verdictColor }}>ATTACKER VIEW</p>
                    <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>Shor&apos;s Algorithm · Quantum Computer</p>
                  </div>
                </div>
                <span className="badge" style={{ background: `${verdictColor}20`, color: verdictColor, border: `1px solid ${verdictColor}44` }}>
                  {result.attacker.verdict}
                </span>
              </div>

              <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: "1.6", marginBottom: "14px" }}>
                {result.attacker.message}
              </p>

              {result.attacker.decrypted_data && (
                <div style={{ padding: "14px", borderRadius: "8px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", marginBottom: "12px" }}>
                  <p style={{ fontSize: "12px", fontWeight: 700, color: "#ef4444", marginBottom: "10px", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                    ⚠ Attacker recovered:
                  </p>
                  {Object.entries(result.attacker.decrypted_data).map(([k, v]) => (
                    <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", padding: "5px 0", borderBottom: "1px solid rgba(239,68,68,0.1)" }}>
                      <span style={{ color: "var(--text-muted)", textTransform: "capitalize" }}>{k.replace(/_/g, " ")}</span>
                      <span style={{ color: "#ef4444", fontWeight: 600, fontFamily: "monospace" }}>{String(v)}</span>
                    </div>
                  ))}
                </div>
              )}

              {!result.attacker.decrypted_data && (
                <div style={{ padding: "12px", borderRadius: "8px", background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.25)" }}>
                  <p style={{ fontSize: "13px", color: "#22c55e", fontWeight: 600, textAlign: "center" }}>
                    🛡 Transaction data inaccessible — encryption held
                  </p>
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "14px" }}>
                <button onClick={reset} className="btn-outline" style={{ padding: "8px 14px", fontSize: "13px" }}>
                  <RefreshCw size={14} /> Try Another Mode
                </button>
              </div>
            </div>
          )}

          {/* NIST ref */}
          {attackerReady && result?.nist_reference && (
            <div style={{ padding: "10px 14px", borderRadius: "8px", background: "rgba(6,182,212,0.06)", border: "1px solid rgba(6,182,212,0.15)" }}>
              <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                📋 <span style={{ color: "var(--cyan)" }}>{result.nist_reference}</span>
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Mode explainer strip */}
      <div style={{ borderTop: "1px solid var(--border)", padding: "32px 24px" }}>
        <div style={{ maxWidth: "1280px", margin: "0 auto", display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px" }}>
          {MODES.map((m) => {
            const Icon = m.id === "classical" ? AlertTriangle : m.id === "hybrid" ? Layers : Shield;
            const active = form.mode === m.id;
            return (
              <div key={m.id} onClick={() => { setForm({ ...form, mode: m.id }); reset(); }}
                style={{ padding: "20px", borderRadius: "12px", cursor: "pointer", transition: "all 0.2s", border: `1px solid ${active ? m.color + "55" : "var(--border)"}`, background: active ? `${m.color}0d` : "transparent" }}>
                <Icon size={20} color={m.color} style={{ marginBottom: "8px" }} />
                <p style={{ fontWeight: 700, fontSize: "14px", color: m.color, marginBottom: "6px" }}>{m.label}</p>
                <p style={{ fontSize: "12px", color: "var(--text-secondary)", lineHeight: "1.5" }}>
                  {m.id === "classical"
                    ? "RSA-2048 encrypts the transaction. Shor's Algorithm factors the modulus and recovers the private key. All data exposed."
                    : m.id === "hybrid"
                    ? "RSA-2048 + Kyber-768 run simultaneously. RSA layer cracked — Kyber layer protects the payload. NIST SP 800-227."
                    : "CRYSTALS-Kyber-768 (FIPS 203) encrypts the transaction. Shor's Algorithm has no periodic structure to exploit. Attacker gets nothing."}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
