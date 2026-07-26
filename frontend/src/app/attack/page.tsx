"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";
import {
  Zap, Shield, AlertTriangle, CheckCircle,
  XCircle, Cpu, Lock, Play, RefreshCw, Loader2, Award, ShieldAlert, ShieldCheck
} from "lucide-react";

/* ─── Types ─────────────────────────────────────────────────────────────── */
interface AttackStep {
  step: number;
  label: string;
  detail: string;
  status?: string;
  layer?: string | null;
}

interface AttackResult {
  algorithm: string;
  target: string;
  steps: AttackStep[];
  verdict: string;
  verdict_color: string;
  explanation: string;
  factors_found?: number[];
  simulation_time_ms?: number;
}

/* ─── Step icon ─────────────────────────────────────────────────────────── */
function StepIcon({ status, index, visible }: { status?: string; index: number; visible: boolean }) {
  if (!visible) return (
    <div style={{ width: "28px", height: "28px", borderRadius: "50%", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 700 }}>{index + 1}</span>
    </div>
  );

  const color =
    status === "cracked"    ? "#ef4444"
    : status === "failed"   ? "#22c55e"
    : status === "safe"     ? "#22c55e"
    : status === "processing"? "#06b6d4"
    : "#06b6d4";

  const Icon =
    status === "cracked"    ? XCircle
    : status === "failed"   ? CheckCircle
    : status === "safe"     ? Shield
    : status === "processing"? Cpu
    : CheckCircle;

  return (
    <div style={{ width: "28px", height: "28px", borderRadius: "50%", background: `${color}22`, border: `1.5px solid ${color}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, animation: "fade-up 0.4s ease both" }}>
      <Icon size={14} color={color} />
    </div>
  );
}

/* ─── Attack Panel ──────────────────────────────────────────────────────── */
function AttackPanel({
  title,
  subtitle,
  accentColor,
  result,
  loading,
  visibleSteps,
  verdictVisible,
  circuitUrl,
}: {
  title: string;
  subtitle: string;
  accentColor: string;
  result: AttackResult | null;
  loading: boolean;
  visibleSteps: number;
  verdictVisible: boolean;
  circuitUrl?: string;
}) {
  return (
    <div
      className="glass"
      style={{
        padding: "28px",
        border: `1px solid ${accentColor}33`,
        display: "flex",
        flexDirection: "column",
        gap: "16px",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            {accentColor === "#ef4444"
              ? <AlertTriangle size={18} color={accentColor} />
              : <Shield size={18} color={accentColor} />}
            <span style={{ fontWeight: 800, fontSize: "16px", color: accentColor }}>{title}</span>
          </div>
          <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>{subtitle}</p>
        </div>
        {loading && <Loader2 size={18} color={accentColor} style={{ animation: "spin 0.7s linear infinite", flexShrink: 0 }} />}
      </div>

      {!result && !loading && (
        <div style={{ padding: "32px 0", textAlign: "center", color: "var(--text-muted)" }}>
          <Cpu size={32} style={{ margin: "0 auto 12px", opacity: 0.25 }} />
          <p style={{ fontSize: "13px" }}>Click &quot;Run Quantum Attacks&quot; to simulate</p>
        </div>
      )}

      {(loading || result) && (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {(result?.steps ?? []).map((step, i) => {
            const visible = i < visibleSteps;
            const stepColor =
              step.status === "cracked"     ? "#ef4444"
              : step.status === "failed"    ? "#22c55e"
              : step.status === "safe"      ? "#22c55e"
              : step.status === "processing"? "#06b6d4"
              : "#06b6d4";

            return (
              <div
                key={step.step}
                style={{
                  display: "flex",
                  gap: "12px",
                  alignItems: "flex-start",
                  opacity: visible ? 1 : 0.2,
                  transition: "opacity 0.4s ease",
                }}
              >
                <StepIcon status={step.status} index={i} visible={visible} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                    <span style={{ fontWeight: 700, fontSize: "13px", color: visible ? stepColor : "var(--text-muted)" }}>
                      {step.label}
                    </span>
                    {step.layer && visible && (
                      <span style={{ fontSize: "10px", padding: "2px 7px", borderRadius: "9999px", background: `${stepColor}20`, color: stepColor, fontWeight: 600 }}>
                        {step.layer}
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: "12px", color: "var(--text-secondary)", lineHeight: "1.6" }}>
                    {visible ? step.detail : "Waiting..."}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {verdictVisible && result && (
        <div
          style={{
            padding: "16px 20px",
            borderRadius: "12px",
            background: `${accentColor}12`,
            border: `1px solid ${accentColor}44`,
            animation: "fade-up 0.5s ease both",
            marginTop: "4px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              {accentColor === "#ef4444" ? <ShieldAlert size={18} color="#ef4444" /> : <ShieldCheck size={18} color="#22c55e" />}
              <span style={{ fontWeight: 800, fontSize: "16px", color: accentColor }}>
                {result.verdict}
              </span>
            </div>
            {result.simulation_time_ms && (
              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                {result.simulation_time_ms}ms
              </span>
            )}
          </div>
          <p style={{ fontSize: "12px", color: "var(--text-secondary)", lineHeight: "1.6", marginBottom: result.factors_found ? "10px" : 0 }}>
            {result.explanation}
          </p>
          {result.factors_found && (
            <div style={{ marginTop: "10px", padding: "8px 12px", borderRadius: "8px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)" }}>
              <span style={{ fontSize: "12px", color: "#ef4444", fontWeight: 600 }}>
                N=15 → Factors found: [{result.factors_found.join(", ")}] — same algorithm scales to 617-digit RSA
              </span>
            </div>
          )}
        </div>
      )}

      {verdictVisible && circuitUrl && (
        <div>
          <p style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "10px", display: "flex", alignItems: "center", gap: "6px" }}>
            <Cpu size={14} color="var(--cyan)" /> Actual Qiskit Circuit (Shor&apos;s Period-Finding)
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={circuitUrl}
            alt="Shor's Algorithm Quantum Circuit"
            style={{
              width: "100%",
              borderRadius: "10px",
              border: "1px solid rgba(6,182,212,0.2)",
            }}
          />
          <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "8px", lineHeight: "1.6" }}>
            8-qubit circuit: 4 counting qubits (superposition via Hadamard) + 4 work qubits (modular exponentiation 7ˣ mod 15) + iQFT → period r=4 → factors 3×5. Scales to ~4000 qubits for RSA-2048.
          </p>
        </div>
      )}
    </div>
  );
}

export default function AttackPage() {
  const [loading, setLoading] = useState(false);
  const [rsaResult, setRsaResult] = useState<AttackResult | null>(null);
  const [kyberResult, setKyberResult] = useState<AttackResult | null>(null);
  const [rsaVisible, setRsaVisible]   = useState(0);
  const [kyberVisible, setKyberVisible] = useState(0);
  const [rsaVerdict, setRsaVerdict]   = useState(false);
  const [kyberVerdict, setKyberVerdict] = useState(false);
  const [error, setError]             = useState<string | null>(null);
  const [circuitUrl, setCircuitUrl]   = useState<string | null>(null);
  const [done, setDone]               = useState(false);

  async function runAttacks() {
    setLoading(true);
    setRsaResult(null);
    setKyberResult(null);
    setRsaVisible(0);
    setKyberVisible(0);
    setRsaVerdict(false);
    setKyberVerdict(false);
    setError(null);
    setDone(false);
    setCircuitUrl(null);

    try {
      const [rsaData, kyberData] = await Promise.all([
        fetch("/api/attack/rsa").then((r) => r.json()),
        fetch("/api/attack/kyber").then((r) => r.json()),
      ]);

      setRsaResult(rsaData);
      setKyberResult(kyberData);

      const rsaSteps   = rsaData.steps.length;
      const kyberSteps = kyberData.steps.length;
      const maxSteps   = Math.max(rsaSteps, kyberSteps);

      for (let i = 1; i <= maxSteps; i++) {
        await new Promise((r) => setTimeout(r, 700));
        if (i <= rsaSteps)   setRsaVisible(i);
        if (i <= kyberSteps) setKyberVisible(i);
      }

      await new Promise((r) => setTimeout(r, 500));
      setRsaVerdict(true);
      await new Promise((r) => setTimeout(r, 300));
      setKyberVerdict(true);

      setCircuitUrl("/api/attack/circuit");
      setDone(true);
    } catch {
      setError("Could not reach backend. Make sure Flask is running on port 5000.");
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setRsaResult(null);
    setKyberResult(null);
    setRsaVisible(0);
    setKyberVisible(0);
    setRsaVerdict(false);
    setKyberVerdict(false);
    setError(null);
    setCircuitUrl(null);
    setDone(false);
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-base)" }}>
      <Navbar />

      {/* Header */}
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "48px 24px 32px" }}>
        <div className="badge badge-red" style={{ marginBottom: "16px", background: "rgba(239,68,68,0.1)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.3)" }}>
          <AlertTriangle size={12} /> Quantum Attack Simulator
        </div>
        <h1 style={{ fontSize: "clamp(28px,4vw,44px)", marginBottom: "12px" }}>
          Shor&apos;s Algorithm vs Modern Encryption
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "16px", maxWidth: "600px", lineHeight: "1.6" }}>
          Watch Shor&apos;s Algorithm attack RSA-2048 and Kyber-768 simultaneously.
          One breaks. One holds. See the actual quantum circuit.
        </p>

        <div style={{ display: "flex", gap: "12px", marginTop: "28px", flexWrap: "wrap" }}>
          <button
            onClick={runAttacks}
            disabled={loading}
            className="btn-primary"
          >
            {loading
              ? <><Loader2 size={18} style={{ animation: "spin 0.7s linear infinite" }} /> Simulating...</>
              : <><Play size={18} /> Run Quantum Attacks</>}
          </button>
          {done && (
            <button onClick={reset} className="btn-outline">
              <RefreshCw size={16} /> Run Again
            </button>
          )}
        </div>

        {error && (
          <div style={{ marginTop: "16px", padding: "12px 16px", borderRadius: "10px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", fontSize: "14px" }}>
            ⚠ {error}
          </div>
        )}
      </div>

      {/* Split panel */}
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "0 24px 32px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
        <AttackPanel
          title="RSA-2048"
          subtitle="Shor's Algorithm — factoring N = p × q"
          accentColor="#ef4444"
          result={rsaResult}
          loading={loading}
          visibleSteps={rsaVisible}
          verdictVisible={rsaVerdict}
          circuitUrl={circuitUrl ?? undefined}
        />
        <AttackPanel
          title="CRYSTALS-Kyber-768"
          subtitle="Shor's Algorithm — LWE lattice attack attempt"
          accentColor="#22c55e"
          result={kyberResult}
          loading={loading}
          visibleSteps={kyberVisible}
          verdictVisible={kyberVerdict}
        />
      </div>

      {/* How Shor's works explainer */}
      {done && (
        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "0 24px 60px" }}>
          <div className="glass" style={{ padding: "36px 40px" }}>
            <h2 style={{ fontSize: "22px", marginBottom: "24px" }}>
              Why RSA Falls and Kyber Holds
            </h2>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "40px" }}>
              {/* RSA */}
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
                  <Lock size={18} color="#ef4444" />
                  <span style={{ fontWeight: 700, color: "#ef4444", fontSize: "15px" }}>RSA — The Structural Problem</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  {[
                    { num: "1", text: "RSA security relies on integer factorisation: given N, find secret primes p and q where N = p × q." },
                    { num: "2", text: "Classically, factoring a 617-digit number takes longer than the age of the universe." },
                    { num: "3", text: "Shor's Algorithm uses Quantum Fourier Transform to find the period of f(x) = aˣ mod N." },
                    { num: "4", text: "From period r, GCD math directly reveals p and q — breaking RSA in polynomial time." },
                    { num: "5", text: "~4,000 logical qubits needed for RSA-2048. Estimated arrival window: 2030–2035." },
                  ].map((item) => (
                    <div key={item.num} style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
                      <div style={{ width: "22px", height: "22px", borderRadius: "50%", background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: "2px" }}>
                        <span style={{ fontSize: "11px", fontWeight: 700, color: "#ef4444" }}>{item.num}</span>
                      </div>
                      <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: "1.6" }}>{item.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Kyber */}
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
                  <Shield size={18} color="#22c55e" />
                  <span style={{ fontWeight: 700, color: "#22c55e", fontSize: "15px" }}>Kyber — Why It Holds</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  {[
                    { num: "1", text: "Kyber is based on Module-LWE (Learning With Errors) hardness problem over polynomial lattices." },
                    { num: "2", text: "Security relies on finding secret vector s given matrix A and noisy vector t = As + e." },
                    { num: "3", text: "LWE has NO periodic structure — Shor's QFT has nothing to exploit. The attack cannot start." },
                    { num: "4", text: "Best known quantum attack (Grover's) gives only √N speedup, leaving 184 bits of security." },
                    { num: "5", text: "NIST FIPS 203 finalized August 2024. Standardized for all new system integrations." },
                  ].map((item) => (
                    <div key={item.num} style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
                      <div style={{ width: "22px", height: "22px", borderRadius: "50%", background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.3)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: "2px" }}>
                        <span style={{ fontSize: "11px", fontWeight: 700, color: "#22c55e" }}>{item.num}</span>
                      </div>
                      <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: "1.6" }}>{item.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Comparison bar */}
            <div style={{ marginTop: "32px", padding: "20px", borderRadius: "12px", background: "rgba(255,255,255,0.02)", border: "1px solid var(--border)" }}>
              <p style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "16px" }}>
                Quantum Security Margin Comparison
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {[
                  { label: "RSA-2048",           bits: 0,   max: 184, color: "#ef4444", tag: "0 bits — broken" },
                  { label: "CRYSTALS-Kyber-768", bits: 184, max: 184, color: "#22c55e", tag: "184 bits — safe" },
                ].map((row) => (
                  <div key={row.label}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                      <span style={{ fontSize: "13px", fontWeight: 600 }}>{row.label}</span>
                      <span style={{ fontSize: "13px", color: row.color, fontWeight: 700 }}>{row.tag}</span>
                    </div>
                    <div style={{ height: "8px", borderRadius: "4px", background: "rgba(255,255,255,0.06)" }}>
                      <div style={{ height: "100%", width: `${(row.bits / row.max) * 100}%`, borderRadius: "4px", background: row.color, boxShadow: `0 0 8px ${row.color}66`, transition: "width 1s ease", minWidth: row.bits === 0 ? "3px" : 0 }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .badge-red { background: rgba(239,68,68,0.1) !important; color: #ef4444 !important; border: 1px solid rgba(239,68,68,0.3) !important; }
      `}</style>
    </div>
  );
}
