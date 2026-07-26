"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import {
  Activity, FileText, CheckCircle, ArrowRight, Download, Loader2, Code, Shield, Layers, AlertTriangle
} from "lucide-react";

interface MigrationStep {
  step: number;
  title: string;
  description: string;
  status: string;
}

interface MigrationResponse {
  current_algorithm: string;
  scan_result: {
    algorithm: string;
    risk_level: string;
    reason: string;
    recommended_replacement: string;
  };
  steps: MigrationStep[];
  generated_at: string;
}

function MigrateContent() {
  const searchParams = useSearchParams();
  const initialAlgo = searchParams.get("algo") || "RSA-2048";

  const [selectedAlgo, setSelectedAlgo] = useState<string>(initialAlgo);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [plan, setPlan] = useState<MigrationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [codeLang, setCodeLang] = useState<"python" | "node">("python");

  async function fetchMigrationPlan(algo: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/migrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ algorithm: algo }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: MigrationResponse = await res.json();
      setPlan(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate migration plan");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchMigrationPlan(selectedAlgo);
  }, [selectedAlgo]);

  async function handleDownloadPDF() {
    setDownloading(true);
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ algorithm: selectedAlgo }),
      });
      if (!res.ok) throw new Error("Failed to generate PDF");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `QuantumShield_Migration_${selectedAlgo}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      alert("Failed to download PDF report");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "48px 24px 60px" }}>
      {/* Header */}
      <div style={{ marginBottom: "32px" }}>
        <div className="badge badge-green" style={{ marginBottom: "16px" }}>
          <Activity size={12} /> Post-Quantum Migration Wizard
        </div>
        <h1 style={{ fontSize: "clamp(28px, 4vw, 44px)", marginBottom: "12px" }}>
          PQC Integration Roadmap & Compliance Report
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "16px", maxWidth: "640px", lineHeight: "1.6" }}>
          Generate a 5-step migration protocol for legacy cryptographic infrastructure and export compliance PDF documentation for audit teams.
        </p>
      </div>

      {/* Controls */}
      <div className="glass" style={{ padding: "24px", marginBottom: "32px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <span style={{ fontSize: "14px", color: "var(--text-muted)", fontWeight: 600 }}>Target Algorithm:</span>
          <select
            value={selectedAlgo}
            onChange={(e) => setSelectedAlgo(e.target.value)}
            style={{
              padding: "10px 16px",
              borderRadius: "10px",
              border: "1px solid var(--border)",
              background: "rgba(255,255,255,0.04)",
              color: "#fff",
              fontSize: "14px",
              fontWeight: 600,
              outline: "none",
            }}
          >
            <option value="RSA-2048">RSA-2048 (Classical)</option>
            <option value="RSA-4096">RSA-4096 (Classical)</option>
            <option value="ECDSA-P256">ECDSA-P256 (ECC)</option>
            <option value="AES-128">AES-128 (Symmetric)</option>
            <option value="CRYSTALS-Kyber-768">CRYSTALS-Kyber-768 (PQC)</option>
          </select>
        </div>

        <button onClick={handleDownloadPDF} disabled={downloading || loading} className="btn-primary">
          {downloading ? (
            <><Loader2 size={18} style={{ animation: "spin 0.7s linear infinite" }} /> Generating PDF...</>
          ) : (
            <><Download size={18} /> Download Compliance PDF Report</>
          )}
        </button>
      </div>

      {loading && (
        <div className="glass" style={{ padding: "64px", textAlign: "center" }}>
          <Loader2 size={40} color="var(--cyan)" style={{ margin: "0 auto 16px", animation: "spin 0.7s linear infinite" }} />
          <p style={{ fontSize: "16px", fontWeight: 600 }}>Analyzing migration dependencies for {selectedAlgo}...</p>
        </div>
      )}

      {error && (
        <div style={{ padding: "16px", borderRadius: "10px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444" }}>
          ⚠ {error}
        </div>
      )}

      {plan && !loading && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "32px", alignItems: "start" }}>

          {/* Left: 5-Step Stepper Roadmap */}
          <div className="glass" style={{ padding: "32px" }}>
            <h2 style={{ fontSize: "20px", fontWeight: 700, marginBottom: "24px", display: "flex", alignItems: "center", gap: "10px" }}>
              <Layers size={20} color="var(--cyan)" /> 5-Phase Migration Execution Plan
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

          {/* Right: Drop-in SDK Concept & Summary */}
          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>

            {/* Target Summary Card */}
            <div className="glass" style={{ padding: "28px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <span className="badge badge-cyan">Assessment Summary</span>
                <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>Target: {plan.current_algorithm}</span>
              </div>

              <div style={{ marginBottom: "16px" }}>
                <span style={{ fontSize: "12px", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 600 }}>
                  Recommended Replacement
                </span>
                <p style={{ fontSize: "18px", fontWeight: 800, color: "#22c55e", marginTop: "4px" }}>
                  {plan.scan_result.recommended_replacement}
                </p>
              </div>

              <div>
                <span style={{ fontSize: "12px", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 600 }}>
                  Risk Justification
                </span>
                <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "4px", lineHeight: "1.5" }}>
                  {plan.scan_result.reason}
                </p>
              </div>
            </div>

            {/* Drop-in Library Code Snippet Card */}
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
                    # BEFORE — Vulnerable Classical RSA<br />
                    from cryptography.hazmat.primitives.asymmetric import rsa<br />
                    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
                  </div>
                  <div style={{ color: "#22c55e" }}>
                    # AFTER — 1-Line QuantumShield Drop-in (Kyber-768)<br />
                    from quantumshield import SecureKey<br />
                    key = SecureKey.generate() # Uses CRYSTALS-Kyber-768 under the hood
                  </div>
                </div>
              ) : (
                <div style={{ fontFamily: "monospace", fontSize: "12px", background: "rgba(0,0,0,0.5)", borderRadius: "10px", padding: "16px", border: "1px solid var(--border)", lineHeight: "1.7" }}>
                  <div style={{ color: "#ef4444", marginBottom: "8px" }}>
                    // BEFORE — Vulnerable Classical RSA<br />
                    const crypto = require(&apos;crypto&apos;);<br />
                    const { publicKey, privateKey } = crypto.generateKeyPairSync(&apos;rsa&apos;, &#123; modulusLength: 2048 &#125;);
                  </div>
                  <div style={{ color: "#22c55e" }}>
                    // AFTER — 1-Line QuantumShield Drop-in (Kyber-768)<br />
                    const &#123; QuantumShield &#125; = require(&apos;quantumshield-pqc&apos;);<br />
                    const { publicKey, secretKey } = QuantumShield.generateKeypair();
                  </div>
                </div>
              )}

              <div style={{ marginTop: "16px", padding: "10px 14px", borderRadius: "8px", background: "rgba(6,182,212,0.06)", border: "1px solid rgba(6,182,212,0.15)", fontSize: "12px", color: "var(--text-muted)" }}>
                💡 Minimal code churn — maintains backwards-compatible interfaces while upgrading backend cryptographic primitives to FIPS 203.
              </div>
            </div>

          </div>

        </div>
      )}
    </div>
  );
}

export default function MigrationPage() {
  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-base)" }}>
      <Navbar />
      <Suspense fallback={<div style={{ color: "#fff", padding: "48px", textAlign: "center" }}>Loading Migration Wizard...</div>}>
        <MigrateContent />
      </Suspense>
    </div>
  );
}
