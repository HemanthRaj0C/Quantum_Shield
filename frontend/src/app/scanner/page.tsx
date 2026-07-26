"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import {
  AlertTriangle, Shield, CheckCircle, Search, ArrowRight, Loader2, Cpu, ShieldAlert, ShieldCheck
} from "lucide-react";

interface ScanResult {
  algorithm: string;
  risk_level: "HIGH" | "MEDIUM" | "LOW";
  risk_color: "red" | "orange" | "green";
  reason: string;
  recommended_replacement: string;
  action_required: boolean;
}

const ALGORITHMS = [
  "RSA-2048",
  "RSA-4096",
  "ECDSA-P256",
  "ECDH-P256",
  "AES-128",
  "AES-256",
  "SHA-1",
  "SHA-256",
  "CRYSTALS-Kyber-768",
  "CRYSTALS-Dilithium-3",
];

export default function ScannerPage() {
  const [selectedAlgo, setSelectedAlgo] = useState<string>("RSA-2048");
  const [customAlgo, setCustomAlgo] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleScan(algoToScan?: string) {
    const algo = algoToScan || customAlgo || selectedAlgo;
    if (!algo) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ algorithm: algo }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: ScanResult = await res.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to scan algorithm");
    } finally {
      setLoading(false);
    }
  }

  const getRiskBadge = (level: string) => {
    if (level === "HIGH") return <span className="badge badge-red"><AlertTriangle size={12} /> HIGH QUANTUM RISK</span>;
    if (level === "MEDIUM") return <span className="badge badge-orange"><AlertTriangle size={12} /> MEDIUM QUANTUM RISK</span>;
    return <span className="badge badge-green"><CheckCircle size={12} /> QUANTUM SAFE</span>;
  };

  const getRiskIcon = (level: string) => {
    if (level === "HIGH") return <ShieldAlert size={36} color="#ef4444" />;
    if (level === "MEDIUM") return <AlertTriangle size={36} color="#f97316" />;
    return <ShieldCheck size={36} color="#22c55e" />;
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-base)" }}>
      <Navbar />

      {/* Header */}
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "48px 24px 32px" }}>
        <div className="badge badge-orange" style={{ marginBottom: "16px" }}>
          <Search size={12} /> Quantum Risk Scanner
        </div>
        <h1 style={{ fontSize: "clamp(28px, 4vw, 44px)", marginBottom: "12px" }}>
          Cryptographic Vulnerability Scanner
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "16px", maxWidth: "640px", lineHeight: "1.6" }}>
          Scan any encryption algorithm, signature scheme, or hash function to determine its vulnerability against Shor&apos;s and Grover&apos;s quantum algorithms.
        </p>
      </div>

      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "0 24px 60px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px", alignItems: "start" }}>

          {/* Left: Input Selection */}
          <div className="glass" style={{ padding: "32px" }}>
            <h2 style={{ fontSize: "18px", fontWeight: 700, marginBottom: "20px" }}>Select Algorithm to Audit</h2>

            {/* Quick Preset Buttons */}
            <div style={{ marginBottom: "24px" }}>
              <label style={{ display: "block", fontSize: "12px", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "10px" }}>
                Preset Standard Algorithms
              </label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                {ALGORITHMS.map((algo) => {
                  const active = selectedAlgo === algo && !customAlgo;
                  return (
                    <button
                      key={algo}
                      type="button"
                      onClick={() => {
                        setSelectedAlgo(algo);
                        setCustomAlgo("");
                        handleScan(algo);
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
            </div>

            {/* Custom Algorithm Input */}
            <div style={{ marginBottom: "24px" }}>
              <label style={{ display: "block", fontSize: "12px", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "8px" }}>
                Or Custom Algorithm Name
              </label>
              <input
                type="text"
                placeholder="e.g. RSA-1024, Ed25519, Blowfish..."
                value={customAlgo}
                onChange={(e) => setCustomAlgo(e.target.value)}
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  borderRadius: "10px",
                  border: "1px solid var(--border)",
                  background: "rgba(255,255,255,0.03)",
                  color: "#fff",
                  fontSize: "14px",
                  outline: "none",
                }}
              />
            </div>

            <button
              onClick={() => handleScan()}
              disabled={loading}
              className="btn-primary"
              style={{ width: "100%" }}
            >
              {loading ? (
                <><Loader2 size={18} style={{ animation: "spin 0.7s linear infinite" }} /> Scanning Cryptographic Schema...</>
              ) : (
                <><Search size={18} /> Run Quantum Security Scan</>
              )}
            </button>

            {error && (
              <p style={{ color: "#ef4444", fontSize: "13px", marginTop: "12px" }}>⚠ {error}</p>
            )}
          </div>

          {/* Right: Scan Results */}
          <div>
            {!result && !loading && (
              <div className="glass" style={{ padding: "56px 32px", textAlign: "center", color: "var(--text-muted)" }}>
                <Cpu size={44} style={{ margin: "0 auto 16px", opacity: 0.25 }} />
                <p style={{ fontSize: "16px", fontWeight: 600, marginBottom: "8px" }}>Ready to Audit</p>
                <p style={{ fontSize: "13px" }}>Select or type an algorithm on the left to analyze its post-quantum resistance.</p>
              </div>
            )}

            {result && (
              <div
                className="glass fade-up"
                style={{
                  padding: "32px",
                  border: `1px solid ${result.risk_color === "red" ? "#ef444455" : result.risk_color === "orange" ? "#f9731655" : "#22c55e55"}`,
                  background: result.risk_color === "red" ? "rgba(239,68,68,0.04)" : result.risk_color === "orange" ? "rgba(249,115,22,0.04)" : "rgba(34,197,94,0.04)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                    {getRiskIcon(result.risk_level)}
                    <div>
                      <h2 style={{ fontSize: "22px", fontWeight: 800 }}>{result.algorithm}</h2>
                      <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>Cryptographic Vulnerability Audit</p>
                    </div>
                  </div>
                  {getRiskBadge(result.risk_level)}
                </div>

                <div style={{ padding: "16px", borderRadius: "10px", background: "rgba(0,0,0,0.3)", border: "1px solid var(--border)", marginBottom: "20px" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                    Vulnerability Analysis
                  </span>
                  <p style={{ fontSize: "14px", color: "var(--text-secondary)", marginTop: "6px", lineHeight: "1.6" }}>
                    {result.reason}
                  </p>
                </div>

                <div style={{ padding: "16px", borderRadius: "10px", background: "rgba(6,182,212,0.06)", border: "1px solid rgba(6,182,212,0.2)", marginBottom: "24px" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--cyan)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                    NIST Approved Replacement
                  </span>
                  <p style={{ fontSize: "16px", fontWeight: 700, color: "#fff", marginTop: "4px" }}>
                    {result.recommended_replacement}
                  </p>
                </div>

                {result.action_required ? (
                  <Link
                    href={`/migrate?algo=${encodeURIComponent(result.algorithm)}`}
                    className="btn-primary"
                    style={{ width: "100%", justifyContent: "center" }}
                  >
                    Generate Migration Plan <ArrowRight size={18} />
                  </Link>
                ) : (
                  <div style={{ padding: "12px", borderRadius: "8px", background: "rgba(34,197,94,0.1)", textAlign: "center", color: "#22c55e", fontWeight: 600, fontSize: "14px" }}>
                    ✓ No immediate migration required for this algorithm.
                  </div>
                )}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
