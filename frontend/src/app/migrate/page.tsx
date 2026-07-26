"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import {
  Activity,
  CheckCircle,
  ArrowRight,
  Download,
  Loader2,
  Code,
  Shield,
  Layers,
  Search,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  FileText,
  Terminal,
} from "lucide-react";

/* ─── Types ─────────────────────────────────────────────────────────────── */
interface ScanResult {
  algorithm: string;
  risk_level: "HIGH" | "MEDIUM" | "LOW";
  risk_color: "red" | "orange" | "green";
  reason: string;
  recommended_replacement: string;
  action_required: boolean;
}

interface MigrationStep {
  step: number;
  title: string;
  description: string;
  status: string;
}

interface MigrationResponse {
  current_algorithm: string;
  scan_result: ScanResult;
  steps: MigrationStep[];
  generated_at: string;
}

const ALGORITHMS = [
  "RSA-2048",
  "RSA-4096",
  "ECDSA-P256",
  "ECDH-P256",
  "AES-128",
  "AES-256",
  "SHA-1",
  "CRYSTALS-Kyber-768",
];

function MigrationHubContent() {
  const searchParams = useSearchParams();
  const initialAlgo  = searchParams.get("algo") || "RSA-2048";

  const [selectedAlgo, setSelectedAlgo] = useState<string>(initialAlgo);
  const [customAlgo, setCustomAlgo]     = useState<string>("");
  const [loading, setLoading]           = useState(false);
  const [downloading, setDownloading]   = useState(false);
  const [plan, setPlan]                 = useState<MigrationResponse | null>(null);
  const [error, setError]               = useState<string | null>(null);
  const [codeLang, setCodeLang]         = useState<"python" | "node">("python");

  async function auditAndMigrate(algoName: string) {
    if (!algoName) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/migrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ algorithm: algoName }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: MigrationResponse = await res.json();
      setPlan(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load migration assessment");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    auditAndMigrate(selectedAlgo);
  }, [selectedAlgo]);

  async function handleDownloadPDF() {
    setDownloading(true);
    try {
      const target = customAlgo || selectedAlgo;
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ algorithm: target }),
      });
      if (!res.ok) throw new Error("Failed to generate PDF");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `QuantumShield_Migration_${target}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch {
      alert("Failed to download PDF report");
    } finally {
      setDownloading(false);
    }
  }

  const getRiskIcon = (level: string) => {
    if (level === "HIGH")   return <ShieldAlert size={28} color="#ef4444" />;
    if (level === "MEDIUM") return <AlertTriangle size={28} color="#f97316" />;
    return <ShieldCheck size={28} color="#22c55e" />;
  };

  const getRiskBadge = (level: string) => {
    if (level === "HIGH")   return <span className="badge badge-red"><ShieldAlert size={12} /> HIGH QUANTUM RISK</span>;
    if (level === "MEDIUM") return <span className="badge badge-orange"><AlertTriangle size={12} /> MEDIUM RISK</span>;
    return <span className="badge badge-green"><ShieldCheck size={12} /> QUANTUM SAFE</span>;
  };

  return (
    <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "48px 24px 60px" }}>
      {/* Header */}
      <div style={{ marginBottom: "36px" }}>
        <div className="badge badge-cyan" style={{ marginBottom: "16px" }}>
          <Activity size={12} /> Unified Migration & Vulnerability Hub
        </div>
        <h1 style={{ fontSize: "clamp(28px, 4vw, 44px)", marginBottom: "12px" }}>
          Cryptographic Audit & Migration Wizard
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "16px", maxWidth: "680px", lineHeight: "1.6" }}>
          Audit legacy algorithms, evaluate quantum vulnerabilities, inspect 5-phase migration roadmaps, view 1-line Drop-in SDK code diffs, and export compliance PDF documentation.
        </p>
      </div>

      {/* Algorithm Selector Card */}
      <div className="glass" style={{ padding: "28px", marginBottom: "32px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <h2 style={{ fontSize: "16px", fontWeight: 700 }}>Select Algorithm to Audit</h2>
            <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>Choose a preset standard or enter a custom algorithm</p>
          </div>
          {plan && (
            <button onClick={handleDownloadPDF} disabled={downloading || loading} className="btn-primary">
              {downloading ? (
                <><Loader2 size={16} style={{ animation: "spin 0.7s linear infinite" }} /> Generating PDF...</>
              ) : (
                <><Download size={16} /> Export Compliance PDF Report</>
              )}
            </button>
          )}
        </div>

        {/* Preset Selector */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "20px" }}>
          {ALGORITHMS.map((algo) => {
            const active = selectedAlgo === algo && !customAlgo;
            return (
              <button
                key={algo}
                type="button"
                onClick={() => {
                  setSelectedAlgo(algo);
                  setCustomAlgo("");
                  auditAndMigrate(algo);
                }}
                style={{
                  padding: "8px 14px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  fontWeight: 600,
                  border: `1px solid ${active ? "var(--cyan)" : "var(--border)"}`,
                  background: active ? "var(--cyan-glow)" : "rgba(255,255,255,0.02)",
                  color: active ? "var(--cyan)" : "var(--text-secondary)",
                  cursor: "pointer",
                  transition: "all 0.2s",
                }}
              >
                {algo}
              </button>
            );
          })}
        </div>

        {/* Custom Input */}
        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          <input
            type="text"
            placeholder="Or enter custom algorithm name (e.g. RSA-1024, Ed25519)..."
            value={customAlgo}
            onChange={(e) => setCustomAlgo(e.target.value)}
            style={{
              flex: 1,
              padding: "10px 14px",
              borderRadius: "10px",
              border: "1px solid var(--border)",
              background: "rgba(255,255,255,0.03)",
              color: "#fff",
              fontSize: "14px",
              outline: "none",
            }}
          />
          {customAlgo && (
            <button
              onClick={() => auditAndMigrate(customAlgo)}
              className="btn-outline"
              style={{ padding: "10px 18px", fontSize: "13px" }}
            >
              <Search size={14} /> Audit Algorithm
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div className="glass" style={{ padding: "64px", textAlign: "center" }}>
          <Loader2 size={40} color="var(--cyan)" style={{ margin: "0 auto 16px", animation: "spin 0.7s linear infinite" }} />
          <p style={{ fontSize: "16px", fontWeight: 600 }}>Analyzing cryptographic dependencies and generating roadmap...</p>
        </div>
      )}

      {error && (
        <div style={{ padding: "16px", borderRadius: "10px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", marginBottom: "24px" }}>
          ⚠ {error}
        </div>
      )}

      {plan && !loading && (
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          
          {/* Audit Result Card */}
          <div
            className="glass"
            style={{
              padding: "32px",
              border: `1px solid ${plan.scan_result.risk_color === "red" ? "rgba(239,68,68,0.3)" : plan.scan_result.risk_color === "orange" ? "rgba(249,115,22,0.3)" : "rgba(34,197,94,0.3)"}`,
              background: plan.scan_result.risk_color === "red" ? "rgba(239,68,68,0.04)" : plan.scan_result.risk_color === "orange" ? "rgba(249,115,22,0.04)" : "rgba(34,197,94,0.04)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                {getRiskIcon(plan.scan_result.risk_level)}
                <div>
                  <h2 style={{ fontSize: "22px", fontWeight: 800 }}>{plan.current_algorithm}</h2>
                  <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>Post-Quantum Cryptographic Assessment</p>
                </div>
              </div>
              {getRiskBadge(plan.scan_result.risk_level)}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
              <div style={{ padding: "16px", borderRadius: "10px", background: "rgba(0,0,0,0.3)", border: "1px solid var(--border)" }}>
                <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  Mathematical Risk Reason
                </span>
                <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "6px", lineHeight: "1.6" }}>
                  {plan.scan_result.reason}
                </p>
              </div>

              <div style={{ padding: "16px", borderRadius: "10px", background: "rgba(6,182,212,0.06)", border: "1px solid rgba(6,182,212,0.2)" }}>
                <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--cyan)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  NIST Recommended Replacement
                </span>
                <p style={{ fontSize: "16px", fontWeight: 700, color: "#fff", marginTop: "6px" }}>
                  {plan.scan_result.recommended_replacement}
                </p>
              </div>
            </div>
          </div>

          {/* 2 Columns: Roadmap Stepper & Code Diff */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "28px", alignItems: "start" }}>

            {/* Left: 5-Phase Roadmap Stepper */}
            <div className="glass" style={{ padding: "32px" }}>
              <h2 style={{ fontSize: "18px", fontWeight: 700, marginBottom: "24px", display: "flex", alignItems: "center", gap: "10px" }}>
                <Layers size={18} color="var(--cyan)" /> 5-Phase Implementation Protocol
              </h2>

              <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
                {plan.steps.map((s) => (
                  <div key={s.step} className="step-line" style={{ paddingLeft: "36px" }}>
                    <div
                      style={{
                        position: "absolute",
                        left: 0,
                        top: "2px",
                        width: "24px",
                        height: "24px",
                        borderRadius: "50%",
                        background: "rgba(6,182,212,0.15)",
                        border: "2px solid var(--cyan)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <span style={{ fontSize: "11px", fontWeight: 800, color: "var(--cyan)" }}>{s.step}</span>
                    </div>

                    <div>
                      <h3 style={{ fontSize: "15px", fontWeight: 700, color: "#fff", marginBottom: "4px" }}>
                        Phase {s.step}: {s.title}
                      </h3>
                      <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: "1.6" }}>
                        {s.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Drop-in SDK Concept */}
            <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
              
              <div className="glass" style={{ padding: "28px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Code size={18} color="var(--cyan)" />
                    <h3 style={{ fontSize: "16px", fontWeight: 700 }}>1-Line Drop-in SDK Migration</h3>
                  </div>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <button
                      onClick={() => setCodeLang("python")}
                      style={{
                        padding: "4px 10px", borderRadius: "6px", fontSize: "12px", fontWeight: 600,
                        border: `1px solid ${codeLang === "python" ? "var(--cyan)" : "var(--border)"}`,
                        background: codeLang === "python" ? "var(--cyan-glow)" : "transparent",
                        color: codeLang === "python" ? "var(--cyan)" : "var(--text-muted)", cursor: "pointer"
                      }}
                    >
                      Python
                    </button>
                    <button
                      onClick={() => setCodeLang("node")}
                      style={{
                        padding: "4px 10px", borderRadius: "6px", fontSize: "12px", fontWeight: 600,
                        border: `1px solid ${codeLang === "node" ? "var(--cyan)" : "var(--border)"}`,
                        background: codeLang === "node" ? "var(--cyan-glow)" : "transparent",
                        color: codeLang === "node" ? "var(--cyan)" : "var(--text-muted)", cursor: "pointer"
                      }}
                    >
                      Node.js
                    </button>
                  </div>
                </div>

                <p style={{ fontSize: "12px", color: "var(--text-secondary)", marginBottom: "16px" }}>
                  Replace legacy RSA key generation with QuantumShield SDK in existing payment microservices:
                </p>

                {codeLang === "python" ? (
                  <div style={{ fontFamily: "monospace", fontSize: "12px", background: "rgba(0,0,0,0.5)", borderRadius: "10px", padding: "16px", border: "1px solid var(--border)", lineHeight: "1.7" }}>
                    <div style={{ color: "#ef4444", marginBottom: "8px" }}>
                      {"# BEFORE — Vulnerable Classical RSA"}<br />
                      {"from cryptography.hazmat.primitives.asymmetric import rsa"}<br />
                      {"key = rsa.generate_private_key(public_exponent=65537, key_size=2048)"}
                    </div>
                    <div style={{ color: "#22c55e" }}>
                      {"# AFTER — 1-Line QuantumShield Drop-in (Kyber-768)"}<br />
                      {"from quantumshield import SecureKey"}<br />
                      {"key = SecureKey.generate() # Uses CRYSTALS-Kyber-768 under the hood"}
                    </div>
                  </div>
                ) : (
                  <div style={{ fontFamily: "monospace", fontSize: "12px", background: "rgba(0,0,0,0.5)", borderRadius: "10px", padding: "16px", border: "1px solid var(--border)", lineHeight: "1.7" }}>
                    <div style={{ color: "#ef4444", marginBottom: "8px" }}>
                      {"// BEFORE — Vulnerable Classical RSA"}<br />
                      {"const crypto = require('crypto');"}<br />
                      {"const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });"}
                    </div>
                    <div style={{ color: "#22c55e" }}>
                      {"// AFTER — 1-Line QuantumShield Drop-in (Kyber-768)"}<br />
                      {"const { publicKey, secretKey } = QuantumShield.generateKeypair();"}
                    </div>
                  </div>
                )}

                <div style={{ marginTop: "16px", padding: "10px 14px", borderRadius: "8px", background: "rgba(6,182,212,0.06)", border: "1px solid rgba(6,182,212,0.15)", fontSize: "12px", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "8px" }}>
                  <Terminal size={14} color="var(--cyan)" />
                  Minimal code churn — maintains backwards-compatible interfaces while upgrading backend cryptographic primitives to FIPS 203.
                </div>
              </div>

              {/* Export CTA Card */}
              <div className="glass" style={{ padding: "24px", textAlign: "center" }}>
                <FileText size={32} color="var(--cyan)" style={{ margin: "0 auto 12px", opacity: 0.8 }} />
                <h3 style={{ fontSize: "16px", fontWeight: 700, marginBottom: "6px" }}>Export Documentation</h3>
                <p style={{ fontSize: "12px", color: "var(--text-secondary)", marginBottom: "16px" }}>
                  Download formal compliance PDF report containing vulnerability assessment, replacement rationale, and implementation timeline.
                </p>
                <button onClick={handleDownloadPDF} disabled={downloading || loading} className="btn-primary" style={{ width: "100%", justifyContent: "center" }}>
                  {downloading ? (
                    <><Loader2 size={16} style={{ animation: "spin 0.7s linear infinite" }} /> Generating PDF...</>
                  ) : (
                    <><Download size={16} /> Download PDF Audit Report</>
                  )}
                </button>
              </div>

            </div>

          </div>

        </div>
      )}
    </div>
  );
}

export default function MigrationHubPage() {
  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-base)" }}>
      <Navbar />
      <Suspense fallback={<div style={{ color: "#fff", padding: "48px", textAlign: "center" }}>Loading Migration Hub...</div>}>
        <MigrationHubContent />
      </Suspense>
    </div>
  );
}
