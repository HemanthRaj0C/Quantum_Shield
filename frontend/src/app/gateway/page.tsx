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
  if (result.encrypted_packet) return result.encrypted_packet;
  if (result.encryption_layers?.layer_1?.encrypted_packet)
    return result.encryption_layers.layer_1.encrypted_packet;
  return "";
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

const INTERCEPT_STEPS = [
  { label: "Monitoring network traffic...",       delay: 0 },
  { label: "Encrypted packet detected on wire...",delay: 600 },
  { label: "Analysing cipher structure...",       delay: 1200 },
  { label: "Running Shor's Algorithm...",         delay: 1900 },
  { label: "Quantum circuit executing...",       delay: 2600 },
];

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
  const [interceptStep, setInterceptStep] = useState(-1);
  const [txnId, setTxnId]               = useState("");
  const [interceptRevealing, setInterceptRevealing] = useState(false);
  const attackerRef = useRef<HTMLDivElement>(null);

  const selectedMode = MODES.find((m) => m.id === form.mode)!;
  const networkStepLabels = getNetworkStepLabels(form.mode);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    setError(null);
    setNetworkStep(0);
    setInterceptStep(-1);
    setInterceptRevealing(false);
    setTxnId(generateTxnId());

    try {
      const stepDurations = [380, 420, 350, 500, 320, 380];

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

      setInterceptRevealing(true);
      for (let i = 0; i < INTERCEPT_STEPS.length; i++) {
        await new Promise((r) => setTimeout(r, INTERCEPT_STEPS[i].delay + (i === 0 ? 200 : 0)));
        setInterceptStep(i);
      }

      setTimeout(() => attackerRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 200);

    } catch (err) {
      setLoading(false);
      setError(err instanceof Error ? err.message : "Failed to connect to backend.");
    }
  }

  function reset() {
    setResult(null);
    setError(null);
    setNetworkStep(-1);
    setInterceptStep(-1);
    setInterceptRevealing(false);
    setTxnId("");
  }

  const verdictColor =
    result?.attacker?.verdict_color === "red"    ? "#ef4444"
    : result?.attacker?.verdict_color === "green"? "#22c55e"
    : "#f97316";

  const interceptedPacket = result ? getInterceptedPacket(result) : "";
  const attackerFullyRevealed = interceptStep >= INTERCEPT_STEPS.length - 1;

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-base)" }}>
      <Navbar />

      {/* Header */}
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "48px 24px 32px" }}>
        <div className="badge badge-cyan" style={{ marginBottom: "16px" }}>
          <Lock size={12} /> Live Payment Gateway Simulation
        </div>
        <h1 style={{ fontSize: "clamp(28px, 4vw, 44px)", marginBottom: "12px" }}>
          UPI Payment Gateway Simulator
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "16px", maxWidth: "560px" }}>
          Transmit a real synthetic UPI transaction payload. Evaluate wire ciphertext interception and Shor&apos;s Algorithm attack resistance in real time.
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
                      onClick={() => { setForm({ ...form, mode: m.id }); reset(); }}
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
                <><Loader2 size={18} style={{ animation: "spin 0.7s linear infinite" }} /> Processing...</>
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
                    Transaction confirmed · {result.total_encryption_time_ms ?? result.encryption_time_ms}ms
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT — Attacker View */}
        <div ref={attackerRef} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>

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
          {!result && !loading && !error && !interceptRevealing && (
            <div className="glass" style={{ padding: "56px 32px", textAlign: "center", color: "var(--text-muted)" }}>
              <Eye size={44} style={{ margin: "0 auto 16px", opacity: 0.25 }} />
              <p style={{ fontSize: "16px", marginBottom: "8px", fontWeight: 600 }}>Attacker View Monitor</p>
              <p style={{ fontSize: "13px", lineHeight: "1.6" }}>
                Transmit a payment payload to observe wire interception and Shor&apos;s Algorithm execution.
              </p>
            </div>
          )}

          {/* Results available */}
          {result && interceptRevealing && (
            <>
              {/* Intercept progress */}
              <div className="glass" style={{ padding: "20px 24px", border: "1px solid rgba(239,68,68,0.25)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
                  <Skull size={18} color="#ef4444" />
                  <span style={{ fontWeight: 700, color: "#ef4444", fontSize: "14px" }}>QUANTUM ATTACK IN PROGRESS</span>
                  {attackerFullyRevealed && <CheckCircle size={16} color={verdictColor} style={{ marginLeft: "auto" }} />}
                </div>
                {INTERCEPT_STEPS.map((s, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "4px 0", opacity: interceptStep >= i ? 1 : 0.2, transition: "opacity 0.4s ease" }}>
                    <span style={{ fontSize: "13px", color: interceptStep >= i ? "var(--text-secondary)" : "var(--text-muted)" }}>
                      {s.label}
                    </span>
                    {interceptStep > i && <span style={{ marginLeft: "auto", fontSize: "11px", color: "#22c55e" }}>✓</span>}
                    {interceptStep === i && !attackerFullyRevealed && (
                      <Loader2 size={12} color="#06b6d4" style={{ marginLeft: "auto", animation: "spin 0.7s linear infinite" }} />
                    )}
                  </div>
                ))}
              </div>

              {/* Intercepted packet */}
              {attackerFullyRevealed && interceptedPacket && (
                <div className="glass" style={{ padding: "20px 24px" }}>
                  <p style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "8px" }}>
                    Intercepted Packet (Wire Ciphertext)
                  </p>
                  <div className="hex-block">
                    {form.mode === "hybrid"
                      ? `[RSA Layer] ${result.encryption_layers?.layer_1?.encrypted_packet ?? ""}
[Kyber Layer] ${result.encryption_layers?.layer_2?.ciphertext ?? ""}`
                      : interceptedPacket}
                  </div>
                  <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "8px" }}>
                    {form.mode === "hybrid"
                      ? "Two-layer ciphertext intercepted. Attacker analyzes structure before running Shor's."
                      : "Raw ciphertext captured from network wire. Shor's Algorithm executing on public key..."}
                  </p>
                </div>
              )}

              {/* Hybrid layers */}
              {attackerFullyRevealed && result.encryption_layers && (
                <div className="glass" style={{ padding: "20px 24px" }}>
                  <p style={{ fontSize: "12px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-muted)", marginBottom: "12px" }}>
                    Encryption Layers (Hybrid Mode)
                  </p>
                  {(Object.values(result.encryption_layers) as Array<{algorithm: string; role: string; time_ms: number; status: string; status_color: string}>).map((l) => {
                    const lColor = l.status_color === "red" ? "#ef4444" : "#22c55e";
                    return (
                      <div key={l.algorithm} style={{ marginBottom: "10px", padding: "12px", borderRadius: "8px", background: `${lColor}0d`, border: `1px solid ${lColor}33` }}>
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

              {/* Final verdict */}
              {attackerFullyRevealed && (
                <div style={{ padding: "22px 24px", borderRadius: "14px", background: `${verdictColor}0d`, border: `1px solid ${verdictColor}44`, animation: "fade-up 0.5s ease both" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "14px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      {result.attacker.attack_success
                        ? <ShieldAlert size={22} color="#ef4444" />
                        : <ShieldCheck size={22} color={verdictColor} />}
                      <div>
                        <p style={{ fontWeight: 800, fontSize: "15px", color: verdictColor }}>ATTACKER VERDICT</p>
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
                        Attacker Recovered Plaintext Payload:
                      </p>
                      {Object.entries(result.attacker.decrypted_data).map(([k, v]) => (
                        <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", padding: "4px 0", borderBottom: "1px solid rgba(239,68,68,0.1)" }}>
                          <span style={{ color: "var(--text-muted)", textTransform: "capitalize" }}>{k.replace(/_/g, " ")}</span>
                          <span style={{ color: "#ef4444", fontWeight: 600, fontFamily: "monospace" }}>{String(v)}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {!result.attacker.decrypted_data && (
                    <div style={{ padding: "12px", borderRadius: "8px", background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.25)" }}>
                      <p style={{ fontSize: "13px", color: "#22c55e", fontWeight: 600, textAlign: "center" }}>
                        Transaction Payload Inaccessible — Quantum Security Held
                      </p>
                    </div>
                  )}

                  <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "14px" }}>
                    <button onClick={reset} className="btn-outline" style={{ padding: "8px 14px", fontSize: "13px" }}>
                      <RefreshCw size={14} /> Test Another Mode
                    </button>
                  </div>
                </div>
              )}

              {attackerFullyRevealed && result.nist_reference && (
                <div style={{ padding: "10px 14px", borderRadius: "8px", background: "rgba(6,182,212,0.06)", border: "1px solid rgba(6,182,212,0.15)" }}>
                  <p style={{ fontSize: "12px", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "6px" }}>
                    <FileText size={14} color="var(--cyan)" />
                    <span style={{ color: "var(--cyan)" }}>{result.nist_reference}</span>
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
