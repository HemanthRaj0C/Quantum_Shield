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

  const [circuitUrl, setCircuitUrl] = useState<string | null>(null);

  async function startAttack(nVal?: number) {
    const targetN = nVal || (customN ? parseInt(customN, 10) : selectedN) || 15;
    setLoading(true);
    setError(null);
    setRsaResult(null);
    setKyberResult(null);
    setRsaStep(1);
    setKyberStep(1);
    setCircuitUrl(null);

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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error executing quantum attack");
    } finally {
      setLoading(false);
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
                    startAttack(n);
                  }}
                  disabled={loading}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    fontWeight: 700,
                    border: `1px solid ${active ? "var(--cyan)" : "var(--border)"}`,
                    background: active ? "var(--cyan-glow)" : "rgba(255,255,255,0.02)",
                    color: active ? "var(--cyan)" : "var(--text-secondary)",
                    cursor: "pointer",
                  }}
                >
                  N = {n}
                </button>
              );
            })}
          </div>

          <div style={{ display: "flex", gap: "12px", alignItems: "center", maxWidth: "560px" }}>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="Or enter custom composite N (e.g. 1517, 21, 35)..."
              value={customN}
              onChange={(e) => setCustomN(e.target.value.replace(/[^0-9]/g, ""))}
              style={{
                flex: 1,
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
            <button
              onClick={() => startAttack()}
              disabled={loading}
              className="btn-primary"
              style={{ padding: "11px 22px", borderRadius: "10px" }}
            >
              {loading ? (
                <><Loader2 size={16} style={{ animation: "spin 0.7s linear infinite" }} /> Executing...</>
              ) : (
                <><Play size={16} /> Execute Attack</>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div style={{ marginTop: "16px", padding: "12px 16px", borderRadius: "10px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", fontSize: "14px" }}>
            ⚠ {error}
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
            <div style={{ padding: "48px 0", textAlign: "center", color: "var(--text-muted)" }}>
              <Cpu size={36} style={{ margin: "0 auto 12px", opacity: 0.3 }} />
              <p style={{ fontSize: "14px", fontWeight: 600 }}>Ready for Execution</p>
              <p style={{ fontSize: "12px", marginTop: "4px" }}>Select a composite target N above and click &quot;Execute Attack&quot;</p>
            </div>
          )}

          {rsaResult && (
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {rsaResult.steps.map((step, i) => {
                const stepNum = i + 1;
                const isUnlocked = stepNum <= rsaStep;
                const isCurrent = stepNum === rsaStep;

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

                    {/* Step 2 Special Feature: Render actual Qiskit Circuit diagram */}
                    {stepNum === 2 && isUnlocked && circuitUrl && (
                      <div style={{ marginTop: "14px", animation: "fade-up 0.4s ease both" }}>
                        <p style={{ fontSize: "11px", fontWeight: 700, color: "var(--cyan)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "8px", display: "flex", alignItems: "center", gap: "6px" }}>
                          <Cpu size={14} /> Actual Qiskit Shor Circuit Output (8-Qubit Model)
                        </p>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={circuitUrl}
                          alt="Qiskit Quantum Circuit"
                          style={{ width: "100%", borderRadius: "8px", border: "1px solid rgba(6,182,212,0.3)" }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Next Step Button for RSA */}
              {rsaStep < 5 ? (
                <button
                  onClick={handleNextRsaStep}
                  style={{
                    width: "100%",
                    padding: "12px",
                    borderRadius: "10px",
                    background: "rgba(239,68,68,0.15)",
                    border: "1px solid #ef444466",
                    color: "#ef4444",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                  }}
                >
                  Advance RSA to Step {rsaStep + 1} <ChevronRight size={16} />
                </button>
              ) : (
                <div style={{ padding: "16px", borderRadius: "12px", background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.4)", marginTop: "8px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                    <ShieldAlert size={22} color="#ef4444" />
                    <span style={{ fontSize: "15px", fontWeight: 800, color: "#ef4444" }}>
                      RSA-{rsaResult.demonstration_n} BROKEN IN 5 STEPS
                    </span>
                  </div>
                  <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: "1.6" }}>
                    Prime factors [{rsaResult.factors_found?.join(", ")}] derived automatically by Shor&apos;s algorithm. Private key recovered.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT PANEL — Kyber Attack Stepper */}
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
            <div style={{ padding: "48px 0", textAlign: "center", color: "var(--text-muted)" }}>
              <Shield size={36} style={{ margin: "0 auto 12px", opacity: 0.3 }} />
              <p style={{ fontSize: "14px", fontWeight: 600 }}>Ready for Resistance Check</p>
              <p style={{ fontSize: "12px", marginTop: "4px" }}>Click &quot;Execute Attack&quot; to test Kyber-768 lattice immunity</p>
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

              {/* Next Step Button for Kyber */}
              {kyberStep < 5 ? (
                <button
                  onClick={handleNextKyberStep}
                  style={{
                    width: "100%",
                    padding: "12px",
                    borderRadius: "10px",
                    background: "rgba(34,197,94,0.15)",
                    border: "1px solid #22c55e66",
                    color: "#22c55e",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                  }}
                >
                  Advance Kyber to Step {kyberStep + 1} <ChevronRight size={16} />
                </button>
              ) : (
                <div style={{ padding: "16px", borderRadius: "12px", background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.4)", marginTop: "8px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                    <ShieldCheck size={22} color="#22c55e" />
                    <span style={{ fontSize: "15px", fontWeight: 800, color: "#22c55e" }}>
                      ATTACK FAILED — QUANTUM SAFE
                    </span>
                  </div>
                  <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: "1.6" }}>
                    No periodic structure exists in Module-LWE lattice matrices. Shor&apos;s QFT cannot start. 184 bits of security held.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

      </div>

      {/* BOTTOM COMPARISON SECTION (Appears when both reach Step 5) */}
      {bothFinished && (
        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "0 24px 60px", animation: "fade-up 0.5s ease both" }}>
          <div className="glass" style={{ padding: "36px 40px", border: "1px solid rgba(6,182,212,0.3)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
              <div>
                <h2 style={{ fontSize: "22px", fontWeight: 800 }}>Comparative Attack Results</h2>
                <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>
                  You executed Shor&apos;s Algorithm against both algorithms on target N = {rsaResult.demonstration_n}.
                </p>
              </div>
              <span className="badge badge-cyan">Quantum Security Summary</span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px", marginBottom: "28px" }}>
              <div style={{ padding: "20px", borderRadius: "12px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)" }}>
                <span style={{ fontSize: "12px", color: "#ef4444", fontWeight: 700, textTransform: "uppercase" }}>RSA-2048 Target</span>
                <div style={{ fontSize: "28px", fontWeight: 800, color: "#ef4444", marginTop: "4px" }}>0 Bits Security</div>
                <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "6px" }}>
                  Broken in 5 steps · Factors [{rsaResult.factors_found?.join(", ")}] derived via QFT period finding.
                </p>
              </div>

              <div style={{ padding: "20px", borderRadius: "12px", background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)" }}>
                <span style={{ fontSize: "12px", color: "#22c55e", fontWeight: 700, textTransform: "uppercase" }}>CRYSTALS-Kyber-768 Target</span>
                <div style={{ fontSize: "28px", fontWeight: 800, color: "#22c55e", marginTop: "4px" }}>184 Bits Security</div>
                <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "6px" }}>
                  5 steps attempted — all failed · Module-LWE lattice has no periodic structure.
                </p>
              </div>
            </div>

            <div style={{ padding: "16px", borderRadius: "10px", background: "rgba(6,182,212,0.06)", border: "1px solid rgba(6,182,212,0.2)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
              <p style={{ fontSize: "14px", color: "var(--text-primary)", fontWeight: 600 }}>
                💡 The underlying mathematical hardness is the difference — not the software implementation.
              </p>
              <Link href="/benchmark" className="btn-primary" style={{ padding: "10px 18px", fontSize: "13px" }}>
                <BarChart3 size={16} /> Run Full Performance Benchmark <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
