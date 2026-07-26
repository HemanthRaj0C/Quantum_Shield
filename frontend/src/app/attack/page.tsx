"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import {
  Zap,
  Shield,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Cpu,
  Lock,
  Play,
  RefreshCw,
  Loader2,
  Award,
  ShieldAlert,
  ShieldCheck,
  ArrowRight,
  ChevronRight,
  Search,
  BarChart3,
  Layers,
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
  demonstration_n?: number;
  factors_found?: number[];
  steps: AttackStep[];
  verdict: string;
  verdict_color: string;
  explanation: string;
  simulation_time_ms?: number;
}

const PRESET_NUMBERS = [15, 21, 33, 35, 55];

export default function AttackPage() {
  const [selectedN, setSelectedN] = useState<number>(15);
  const [customN, setCustomN] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [rsaResult, setRsaResult] = useState<AttackResult | null>(null);
  const [kyberResult, setKyberResult] = useState<AttackResult | null>(null);

  // Stepper positions (1 to 5)
  const [rsaStep, setRsaStep] = useState<number>(1);
  const [kyberStep, setKyberStep] = useState<number>(1);

  const [autoRunning, setAutoRunning] = useState<boolean>(false);
  const [circuitUrl, setCircuitUrl] = useState<string | null>(null);
  const [imgLoading, setImgLoading] = useState<boolean>(true);

  async function startAttack(nVal?: number, autoRun = false) {
    const targetN = nVal || (customN ? parseInt(customN, 10) : selectedN) || 15;
    setLoading(true);
    setError(null);
    setRsaResult(null);
    setKyberResult(null);
    setRsaStep(1);
    setKyberStep(1);
    setCircuitUrl(null);
    setImgLoading(true);

    try {
      const [rsaData, kyberData] = await Promise.all([
        fetch(`/api/attack/rsa?n=${targetN}`).then((r) => {
          if (!r.ok) throw new Error("Failed to fetch RSA attack simulation");
          return r.json();
        }),
        fetch("/api/attack/kyber").then((r) => {
          if (!r.ok) throw new Error("Failed to fetch Kyber attack simulation");
          return r.json();
        }),
      ]);

      setRsaResult(rsaData);
      setKyberResult(kyberData);
      setCircuitUrl("/api/attack/circuit");
      setLoading(false);

      if (autoRun) {
        setAutoRunning(true);
        for (let s = 1; s <= 5; s++) {
          setRsaStep(s);
          setKyberStep(s);
          await new Promise((r) => setTimeout(r, 650));
        }
        setAutoRunning(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error executing quantum attack");
      setLoading(false);
      setAutoRunning(false);
    }
  }

  function handleNextRsaStep() {
    if (rsaStep < 5) setRsaStep((prev) => prev + 1);
  }

  function handleNextKyberStep() {
    if (kyberStep < 5) setKyberStep((prev) => prev + 1);
  }

  function resetAll() {
    setRsaResult(null);
    setKyberResult(null);
    setRsaStep(1);
    setKyberStep(1);
    setError(null);
    setCircuitUrl(null);
    setAutoRunning(false);
  }

  const bothFinished = rsaStep === 5 && kyberStep === 5 && rsaResult && kyberResult;

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-base)" }}>
      <Navbar />

      {/* Header */}
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "48px 24px 32px" }}>
        <div className="badge badge-red" style={{ marginBottom: "16px", background: "rgba(239,68,68,0.1)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.3)" }}>
          <AlertTriangle size={12} /> Step-by-Step Quantum Attack Visualizer
        </div>
        <h1 style={{ fontSize: "clamp(28px, 4vw, 44px)", marginBottom: "12px" }}>
          Shor&apos;s Algorithm vs Modern Encryption
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "16px", maxWidth: "680px", lineHeight: "1.6" }}>
          Execute Shor&apos;s Algorithm step-by-step against RSA and Kyber-768.
          Select a composite modulus target $N$, advance through quantum period-finding phases, and inspect the real Qiskit circuit diagram.
        </p>

        {/* Dynamic Target N Controls */}
        <div style={{ marginTop: "28px", display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            <span style={{ fontSize: "13px", color: "var(--text-muted)", fontWeight: 600 }}>
              Target RSA Composite Modulus (N = p × q):
            </span>
            {PRESET_NUMBERS.map((n) => {
              const active = selectedN === n && !customN;
              return (
                <button
                  key={n}
                  onClick={() => {
                    setSelectedN(n);
                    setCustomN("");
                    startAttack(n, false); // Selecting preset loads target WITHOUT auto-running
                  }}
                  disabled={loading || autoRunning}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    fontWeight: 700,
                    border: `1px solid ${active ? "var(--cyan)" : "var(--border)"}`,
                    background: active ? "var(--cyan-glow)" : "rgba(255,255,255,0.02)",
                    color: active ? "var(--cyan)" : "var(--text-secondary)",
                    cursor: "pointer",
                    transition: "all 0.2s",
                  }}
                >
                  N = {n}
                </button>
              );
            })}
          </div>

          {/* Action Row: Custom N Input + STEP-BY-STEP FIRST + AUTO-RUN SECOND */}
          <div style={{ display: "flex", gap: "12px", alignItems: "center", maxWidth: "680px", flexWrap: "wrap" }}>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="Or enter custom composite N (e.g. 1517)..."
              value={customN}
              onChange={(e) => setCustomN(e.target.value.replace(/[^0-9]/g, ""))}
              onKeyDown={(e) => {
                if (e.key === "Enter") startAttack(undefined, false);
              }}
              style={{
                flex: 1,
                minWidth: "220px",
                padding: "11px 16px",
                borderRadius: "10px",
                border: "1px solid var(--border)",
                background: "rgba(15, 22, 41, 0.8)",
                color: "#fff",
                fontSize: "14px",
                fontFamily: "monospace",
                outline: "none",
                transition: "all 0.2s",
                boxShadow: customN ? "0 0 12px rgba(6,182,212,0.2)" : "none",
                borderColor: customN ? "var(--cyan)" : "var(--border)",
              }}
            />
            
            {/* BUTTON 1 (FIRST): STEP-BY-STEP ADVANCE */}
            <button
              onClick={() => {
                if (!rsaResult) {
                  startAttack(undefined, false);
                } else {
                  handleNextRsaStep();
                  handleNextKyberStep();
                }
              }}
              disabled={loading || autoRunning || rsaStep === 5}
              className="btn-outline"
              style={{
                padding: "11px 20px",
                borderRadius: "10px",
                whiteSpace: "nowrap",
                fontWeight: 700,
                fontSize: "13px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                borderColor: "rgba(34,197,94,0.5)",
                color: "#22c55e",
                background: "rgba(34,197,94,0.12)",
                cursor: rsaStep === 5 ? "not-allowed" : "pointer",
              }}
            >
              <ArrowRight size={16} /> {rsaResult ? `Next Step (${rsaStep}/5)` : "Step-by-Step Attack"}
            </button>

            {/* BUTTON 2 (SECOND): AUTO-RUN ATTACK */}
            <button
              onClick={() => startAttack(undefined, true)}
              disabled={loading || autoRunning}
              className="btn-primary"
              style={{
                padding: "11px 20px",
                borderRadius: "10px",
                whiteSpace: "nowrap",
                fontWeight: 700,
                fontSize: "13px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                background: autoRunning
                  ? "linear-gradient(135deg, #ef4444, #dc2626)"
                  : "linear-gradient(135deg, #06b6d4, #0891b2)",
                boxShadow: autoRunning
                  ? "0 0 16px rgba(239,68,68,0.4)"
                  : "0 0 12px rgba(6,182,212,0.3)",
              }}
            >
              {loading ? (
                <><Loader2 size={16} style={{ animation: "spin 0.7s linear infinite" }} /> Initializing...</>
              ) : autoRunning ? (
                <><Zap size={16} style={{ animation: "spin 1s linear infinite" }} /> Auto-Running ({rsaStep}/5)...</>
              ) : (
                <><Zap size={16} /> Auto-Run Attack</>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div style={{ marginTop: "16px", padding: "12px 16px", borderRadius: "10px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", fontSize: "14px", display: "flex", alignItems: "center", gap: "8px" }}>
            <AlertTriangle size={16} color="#ef4444" /> {error}
          </div>
        )}
      </div>

      {/* Main Split Panels */}
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "0 24px 40px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>

        {/* LEFT PANEL — RSA Attack Stepper */}
        <div className="glass" style={{ padding: "28px", border: "1px solid rgba(239,68,68,0.3)", display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <AlertTriangle size={18} color="#ef4444" />
                <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#ef4444" }}>RSA-{rsaResult?.demonstration_n || selectedN} Attack Panel</h3>
              </div>
              <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "2px" }}>
                Shor&apos;s Algorithm Period-Finding Execution
              </p>
            </div>
            {rsaResult && (
              <span className="badge" style={{ background: "rgba(239,68,68,0.15)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.3)" }}>
                Step {rsaStep} of 5
              </span>
            )}
          </div>

          {!rsaResult && !loading && (
            <div style={{ padding: "40px 20px", textAlign: "center", color: "var(--text-muted)" }}>
              <Cpu size={36} style={{ margin: "0 auto 12px", opacity: 0.3 }} />
              <p style={{ fontSize: "14px", fontWeight: 600 }}>Ready for Execution</p>
              <p style={{ fontSize: "12px", marginTop: "4px" }}>Select a composite target N above and click &quot;Step-by-Step Attack&quot; or &quot;Auto-Run Attack&quot;</p>
            </div>
          )}

          {rsaResult && (
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {rsaResult.steps.map((step, i) => {
                const stepNum = i + 1;
                const isUnlocked = stepNum <= rsaStep;

                return (
                  <div
                    key={step.step}
                    style={{
                      padding: "16px",
                      borderRadius: "12px",
                      background: isUnlocked ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.01)",
                      border: `1px solid ${isUnlocked ? "rgba(239,68,68,0.3)" : "var(--border)"}`,
                      opacity: isUnlocked ? 1 : 0.4,
                      transition: "all 0.3s ease",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "6px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <div style={{ width: "24px", height: "24px", borderRadius: "50%", background: isUnlocked ? "rgba(239,68,68,0.2)" : "rgba(255,255,255,0.05)", border: `1px solid ${isUnlocked ? "#ef4444" : "var(--border)"}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <span style={{ fontSize: "11px", fontWeight: 800, color: isUnlocked ? "#ef4444" : "var(--text-muted)" }}>{step.step}</span>
                        </div>
                        <span style={{ fontWeight: 700, fontSize: "14px", color: isUnlocked ? "#fff" : "var(--text-muted)" }}>
                          {step.label}
                        </span>
                      </div>
                      {isUnlocked && stepNum < rsaStep && (
                        <CheckCircle size={16} color="#22c55e" />
                      )}
                    </div>

                    <p style={{ fontSize: "13px", color: isUnlocked ? "var(--text-secondary)" : "var(--text-muted)", lineHeight: "1.6", marginTop: "4px" }}>
                      {isUnlocked ? step.detail : "Step locked — advance to unlock."}
                    </p>

                    {/* Step 2 Special Feature: Render actual Qiskit Circuit diagram with Skeleton Loader */}
                    {stepNum === 2 && isUnlocked && circuitUrl && (
                      <div style={{ marginTop: "14px", animation: "fade-up 0.4s ease both" }}>
                        <p style={{ fontSize: "11px", fontWeight: 700, color: "var(--cyan)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "8px", display: "flex", alignItems: "center", gap: "6px" }}>
                          <Cpu size={14} /> Actual Qiskit Shor Circuit Output (8-Qubit Model)
                        </p>

                        {imgLoading && (
                          <div style={{ padding: "32px 16px", textAlign: "center", background: "rgba(0,0,0,0.5)", borderRadius: "8px", border: "1px dashed var(--border)", display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
                            <Loader2 size={24} style={{ animation: "spin 0.7s linear infinite", color: "var(--cyan)" }} />
                            <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 600 }}>Generating 8-Qubit Qiskit Quantum Circuit Diagram...</span>
                          </div>
                        )}

                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={circuitUrl}
                          alt="Qiskit Quantum Circuit"
                          onLoad={() => setImgLoading(false)}
                          style={{
                            width: "100%", borderRadius: "8px", border: "1px solid rgba(6,182,212,0.3)",
                            display: imgLoading ? "none" : "block",
                          }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}

              {/* RSA Final Verdict Box */}
              {rsaStep === 5 && (
                <div style={{ padding: "18px", borderRadius: "12px", background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.4)", animation: "fade-up 0.4s ease both" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                    <ShieldAlert size={22} color="#ef4444" />
                    <span style={{ fontSize: "15px", fontWeight: 800, color: "#ef4444" }}>
                      {rsaResult.verdict}
                    </span>
                  </div>
                  <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: "1.6" }}>
                    {rsaResult.explanation}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT PANEL — Kyber-768 Attack Stepper */}
        <div className="glass" style={{ padding: "28px", border: "1px solid rgba(34,197,94,0.3)", display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Shield size={18} color="#22c55e" />
                <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#22c55e" }}>CRYSTALS-Kyber-768 Panel</h3>
              </div>
              <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "2px" }}>
                Module-LWE Lattice Shor&apos;s Resistance Evaluation
              </p>
            </div>
            {kyberResult && (
              <span className="badge" style={{ background: "rgba(34,197,94,0.15)", color: "#22c55e", border: "1px solid rgba(34,197,94,0.3)" }}>
                Step {kyberStep} of 5
              </span>
            )}
          </div>

          {!kyberResult && !loading && (
            <div style={{ padding: "40px 20px", textAlign: "center", color: "var(--text-muted)" }}>
              <Shield size={36} style={{ margin: "0 auto 12px", opacity: 0.3 }} />
              <p style={{ fontSize: "14px", fontWeight: 600 }}>Ready for Evaluation</p>
              <p style={{ fontSize: "12px", marginTop: "4px" }}>Start attack above to evaluate lattice resistance</p>
            </div>
          )}

          {kyberResult && (
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {kyberResult.steps.map((step, i) => {
                const stepNum = i + 1;
                const isUnlocked = stepNum <= kyberStep;

                return (
                  <div
                    key={step.step}
                    style={{
                      padding: "16px",
                      borderRadius: "12px",
                      background: isUnlocked ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.01)",
                      border: `1px solid ${isUnlocked ? "rgba(34,197,94,0.3)" : "var(--border)"}`,
                      opacity: isUnlocked ? 1 : 0.4,
                      transition: "all 0.3s ease",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "6px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <div style={{ width: "24px", height: "24px", borderRadius: "50%", background: isUnlocked ? "rgba(34,197,94,0.2)" : "rgba(255,255,255,0.05)", border: `1px solid ${isUnlocked ? "#22c55e" : "var(--border)"}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <span style={{ fontSize: "11px", fontWeight: 800, color: isUnlocked ? "#22c55e" : "var(--text-muted)" }}>{step.step}</span>
                        </div>
                        <span style={{ fontWeight: 700, fontSize: "14px", color: isUnlocked ? "#fff" : "var(--text-muted)" }}>
                          {step.label}
                        </span>
                      </div>
                      {isUnlocked && stepNum < kyberStep && (
                        <CheckCircle size={16} color="#22c55e" />
                      )}
                    </div>

                    <p style={{ fontSize: "13px", color: isUnlocked ? "var(--text-secondary)" : "var(--text-muted)", lineHeight: "1.6", marginTop: "4px" }}>
                      {isUnlocked ? step.detail : "Step locked — advance to unlock."}
                    </p>
                  </div>
                );
              })}

              {/* Kyber Final Verdict Box */}
              {kyberStep === 5 && (
                <div style={{ padding: "18px", borderRadius: "12px", background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.4)", animation: "fade-up 0.4s ease both" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                    <ShieldCheck size={22} color="#22c55e" />
                    <span style={{ fontSize: "15px", fontWeight: 800, color: "#22c55e" }}>
                      {kyberResult.verdict}
                    </span>
                  </div>
                  <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: "1.6" }}>
                    {kyberResult.explanation}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

      </div>

      {/* Summary Banner when both attacks finish */}
      {bothFinished && (
        <div style={{ maxWidth: "1280px", margin: "0 auto 60px", padding: "0 24px" }}>
          <div className="glass fade-up" style={{ padding: "28px", border: "1px solid rgba(6,182,212,0.3)", background: "rgba(6,182,212,0.05)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <Award size={28} color="var(--cyan)" />
                <h3 style={{ fontSize: "20px", fontWeight: 800 }}>Quantum Attack Simulation Summary</h3>
              </div>
              <button onClick={resetAll} className="btn-outline" style={{ padding: "8px 16px", fontSize: "13px" }}>
                <RefreshCw size={14} /> Reset Simulation
              </button>
            </div>
            <p style={{ color: "var(--text-secondary)", fontSize: "14px", lineHeight: "1.7" }}>
              Shor&apos;s Algorithm successfully derived secret factors for RSA-{rsaResult?.demonstration_n || selectedN} in polynomial time by finding period $r$.
              Conversely, CRYSTALS-Kyber-768 resisted Shor&apos;s attack entirely because Module-LWE has no periodic structure to exploit, preserving 184 bits of post-quantum security.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
