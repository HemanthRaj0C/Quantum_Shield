"use client";

import { useState, useEffect, useRef } from "react";
import Navbar from "@/components/Navbar";
import {
  BarChart3, Shield, Zap, Play, Loader2, AlertTriangle,
  CheckCircle, ArrowUpRight, Cpu, Clock, Key, Award
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";

/* ─── Types ─────────────────────────────────────────────────────────────── */
interface MetricStats {
  mean: number;
  median: number;
  min: number;
  max: number;
  stdev: number;
  p95: number;
  p99: number;
  confidence_interval_95: [number, number];
  throughput_per_sec: number;
  sample_size: number;
}

interface AlgoBenchmark {
  algorithm: string;
  key_gen_time_ms: number;
  public_key_size_bytes: number;
  nist_category?: number;
  quantum_resistant: boolean;
  nist_standard?: string;
  encryption?: MetricStats;
  decryption?: MetricStats;
  encapsulation?: MetricStats;
  decapsulation?: MetricStats;
}

interface BenchmarkResponse {
  sample_size: number;
  total_benchmark_time_ms: number;
  rsa: AlgoBenchmark;
  kyber: AlgoBenchmark;
  chart_data: Array<{
    metric: string;
    "RSA-2048": number;
    "ML-KEM-768": number;
  }>;
  comparison: Record<"key_gen" | "encryption" | "decryption", { winner: string; times: number | null }>;
}

const SAMPLE_SIZES = [
  { n: 10, label: "Quick" },
  { n: 50, label: "Normal" },
  { n: 100, label: "Standard" },
  { n: 500, label: "Thorough" },
];

const describe = (c: { winner: string; times: number | null }) => (c.times ? `${c.winner}, ${c.times}×` : c.winner);

export default function BenchmarkPage() {
  const [sampleSize, setSampleSize] = useState<number>(100);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<BenchmarkResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Sliding tab pill indicator
  const [tabStyle, setTabStyle] = useState<{ left: number; width: number }>({ left: 0, width: 0 });
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const activeIndex = SAMPLE_SIZES.findIndex((s) => s.n === sampleSize);

  useEffect(() => {
    const el = tabRefs.current[activeIndex];
    if (el) {
      setTabStyle({ left: el.offsetLeft, width: el.offsetWidth });
    }
  }, [activeIndex]);

  async function runBenchmark() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/benchmark?n=${sampleSize}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: BenchmarkResponse = await res.json();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect to backend");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-base)" }}>
      <Navbar />

      {/* Header */}
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "48px 24px 32px" }}>
        <div className="badge badge-cyan" style={{ marginBottom: "16px" }}>
          <BarChart3 size={12} /> Performance & Security Benchmark Engine
        </div>
        <h1 style={{ fontSize: "clamp(28px, 4vw, 44px)", marginBottom: "12px" }}>
          RSA-2048 vs ML-KEM-768 Benchmark
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "16px", maxWidth: "680px", lineHeight: "1.6" }}>
          Run synthetic UPI workloads through both cryptographic suites.
          Measures key generation latency, encryption throughput, and timing variance, measured on this machine.
        </p>

        {/* Controls */}
        <div style={{ display: "flex", gap: "16px", alignItems: "center", marginTop: "28px", flexWrap: "wrap" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>Sample Size</span>
            <div className="tab-bar" style={{ position: "relative" }}>
              <div
                className="tab-indicator"
                style={{
                  transform: `translateX(${tabStyle.left}px)`,
                  width: `${tabStyle.width}px`,
                  opacity: tabStyle.width > 0 ? 1 : 0,
                }}
              />
              {SAMPLE_SIZES.map(({ n, label }, idx) => (
                <button
                  key={n}
                  ref={(el) => { tabRefs.current[idx] = el; }}
                  onClick={() => setSampleSize(n)}
                  disabled={loading}
                  className={`tab-btn${sampleSize === n ? " active" : ""}`}
                >
                  {n}
                  <span style={{ fontSize: "10px", opacity: 0.7 }}>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={runBenchmark}
            disabled={loading}
            className="btn-outline"
            style={{
              marginTop: "18px",
              opacity: loading ? 0.5 : 1,
              padding: "9px 18px",
              fontSize: "13px",
            }}
          >
            {loading ? (
              <><Loader2 size={15} style={{ animation: "spin 0.7s linear infinite" }} /> Running {sampleSize} txns...</>
            ) : (
              <><Play size={15} /> Run Benchmark</>
            )}
          </button>
        </div>

        {error && (
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "16px", padding: "12px 16px", borderRadius: "10px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", fontSize: "14px" }}>
            <AlertTriangle size={15} />
            {error} — Ensure backend is running.
          </div>
        )}
      </div>

      {/* Main Content */}
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "0 24px 60px" }}>
        {!data && !loading && (
          <div className="glass" style={{ padding: "64px 32px", textAlign: "center", color: "var(--text-muted)" }}>
            <BarChart3 size={48} style={{ margin: "0 auto 16px", opacity: 0.25 }} />
            <p style={{ fontSize: "16px", marginBottom: "8px", fontWeight: 600 }}>No Benchmark Data Generated Yet</p>
            <p style={{ fontSize: "14px" }}>Click &quot;Run Benchmark&quot; above to execute live performance tests.</p>
          </div>
        )}

        {loading && (
          <div className="glass" style={{ padding: "64px 32px", textAlign: "center" }}>
            <Loader2 size={40} color="var(--cyan)" style={{ margin: "0 auto 16px", animation: "spin 0.7s linear infinite" }} />
            <p style={{ fontSize: "16px", fontWeight: 700, marginBottom: "6px" }}>Executing Workload ({sampleSize} transactions)...</p>
            <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>Measuring key pair creation, encapsulation, and statistical variance...</p>
          </div>
        )}

        {data && !loading && (
          <div style={{ display: "flex", flexDirection: "column", gap: "32px" }}>
            
            {/* Top Overview Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
              <div className="glass" style={{ padding: "20px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                  <Clock size={18} color="#06b6d4" />
                  <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 600 }}>KEY GENERATION: {data.comparison.key_gen.winner}</span>
                </div>
                <div style={{ fontSize: "28px", fontWeight: 800, color: "#22c55e" }}>
                  {data.comparison.key_gen.times}× faster
                </div>
                <p style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "4px" }}>
                  ML-KEM ({data.kyber.key_gen_time_ms.toFixed(2)}ms) vs RSA ({data.rsa.key_gen_time_ms.toFixed(2)}ms)
                </p>
              </div>

              <div className="glass" style={{ padding: "20px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                  <Zap size={18} color="#a855f7" />
                  <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 600 }}>THROUGHPUT</span>
                </div>
                <div style={{ fontSize: "28px", fontWeight: 800, color: "#06b6d4" }}>
                  {data.kyber.encapsulation?.throughput_per_sec.toLocaleString() || "N/A"} <span style={{ fontSize: "14px", fontWeight: 600 }}>ops/s</span>
                </div>
                <p style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "4px" }}>
                  ML-KEM-768 Encapsulation Throughput
                </p>
              </div>

              <div className="glass" style={{ padding: "20px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                  <Key size={18} color="#f97316" />
                  <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 600 }}>PUBLIC KEY OVERHEAD</span>
                </div>
                <div style={{ fontSize: "28px", fontWeight: 800, color: "#f97316" }}>
                  {data.kyber.public_key_size_bytes} B
                </div>
                <p style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "4px" }}>
                  RSA: {data.rsa.public_key_size_bytes}B (ML-KEM is {(data.kyber.public_key_size_bytes / data.rsa.public_key_size_bytes).toFixed(1)}× larger)
                </p>
              </div>

              <div className="glass" style={{ padding: "20px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                  <Shield size={18} color="#22c55e" />
                  <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 600 }}>NIST CATEGORY</span>
                </div>
                <div style={{ fontSize: "28px", fontWeight: 800, color: "#22c55e" }}>
                  Level {data.kyber.nist_category}
                </div>
                <p style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "4px" }}>
                  ML-KEM-768 (FIPS 203). RSA-2048 is not safe against a large quantum computer.
                </p>
              </div>
            </div>

            {/* Visual Charts */}
            <div className="glass" style={{ padding: "28px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
                <div>
                  <h3 style={{ fontSize: "18px", fontWeight: 700 }}>Performance & Security Metrics</h3>
                  <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>Side-by-side comparative analysis ({data.rsa.encryption?.sample_size} runs, key generation measured separately)</p>
                </div>
                <span className="badge badge-cyan">Live API Benchmark</span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px" }}>
                {data.chart_data.map((row) => (
                  <div key={row.metric}>
                    <p style={{ fontSize: "12px", fontWeight: 700, textAlign: "center", marginBottom: "6px" }}>{row.metric}</p>
                    <div style={{ width: "100%", height: "260px" }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={[row]} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                          <XAxis dataKey="metric" tick={false} stroke="var(--text-secondary)" />
                          <YAxis stroke="var(--text-secondary)" tick={{ fontSize: 11 }} />
                          <Tooltip contentStyle={{ background: "#0f1629", borderColor: "rgba(6,182,212,0.3)", borderRadius: "8px", color: "#fff" }} />
                          <Legend />
                          <Bar dataKey="RSA-2048" fill="#ef4444" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="ML-KEM-768" fill="#22c55e" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Statistical Variance Breakdown Table */}
            <div className="glass" style={{ padding: "28px" }}>
              <h3 style={{ fontSize: "18px", fontWeight: 700, marginBottom: "16px" }}>
                Detailed Latency & Timing Variance (ms)
              </h3>
              
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--border)", color: "var(--text-muted)" }}>
                      <th style={{ padding: "12px 16px" }}>Algorithm & Operation</th>
                      <th style={{ padding: "12px 16px" }}>Mean</th>
                      <th style={{ padding: "12px 16px" }}>Median (P50)</th>
                      <th style={{ padding: "12px 16px" }}>Min / Max</th>
                      <th style={{ padding: "12px 16px" }}>P95</th>
                      <th style={{ padding: "12px 16px" }}>P99</th>
                      <th style={{ padding: "12px 16px" }}>95% CI</th>
                      <th style={{ padding: "12px 16px" }}>Throughput</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* RSA Encrypt */}
                    {data.rsa.encryption && (
                      <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                        <td style={{ padding: "12px 16px", fontWeight: 600, color: "#ef4444" }}>RSA-2048 Encrypt</td>
                        <td style={{ padding: "12px 16px" }}>{data.rsa.encryption.mean} ms</td>
                        <td style={{ padding: "12px 16px" }}>{data.rsa.encryption.median} ms</td>
                        <td style={{ padding: "12px 16px" }}>{data.rsa.encryption.min} / {data.rsa.encryption.max}</td>
                        <td style={{ padding: "12px 16px" }}>{data.rsa.encryption.p95} ms</td>
                        <td style={{ padding: "12px 16px" }}>{data.rsa.encryption.p99} ms</td>
                        <td style={{ padding: "12px 16px" }}>[{data.rsa.encryption.confidence_interval_95.join(", ")}]</td>
                        <td style={{ padding: "12px 16px", color: "var(--cyan)" }}>{data.rsa.encryption.throughput_per_sec} ops/s</td>
                      </tr>
                    )}
                    {/* RSA Decrypt */}
                    {data.rsa.decryption && (
                      <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                        <td style={{ padding: "12px 16px", fontWeight: 600, color: "#ef4444" }}>RSA-2048 Decrypt</td>
                        <td style={{ padding: "12px 16px" }}>{data.rsa.decryption.mean} ms</td>
                        <td style={{ padding: "12px 16px" }}>{data.rsa.decryption.median} ms</td>
                        <td style={{ padding: "12px 16px" }}>{data.rsa.decryption.min} / {data.rsa.decryption.max}</td>
                        <td style={{ padding: "12px 16px" }}>{data.rsa.decryption.p95} ms</td>
                        <td style={{ padding: "12px 16px" }}>{data.rsa.decryption.p99} ms</td>
                        <td style={{ padding: "12px 16px" }}>[{data.rsa.decryption.confidence_interval_95.join(", ")}]</td>
                        <td style={{ padding: "12px 16px", color: "var(--cyan)" }}>{data.rsa.decryption.throughput_per_sec} ops/s</td>
                      </tr>
                    )}
                    {/* ML-KEM encapsulate */}
                    {data.kyber.encapsulation && (
                      <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.05)", background: "rgba(34,197,94,0.03)" }}>
                        <td style={{ padding: "12px 16px", fontWeight: 600, color: "#22c55e" }}>ML-KEM-768 Encapsulate</td>
                        <td style={{ padding: "12px 16px" }}>{data.kyber.encapsulation.mean} ms</td>
                        <td style={{ padding: "12px 16px" }}>{data.kyber.encapsulation.median} ms</td>
                        <td style={{ padding: "12px 16px" }}>{data.kyber.encapsulation.min} / {data.kyber.encapsulation.max}</td>
                        <td style={{ padding: "12px 16px" }}>{data.kyber.encapsulation.p95} ms</td>
                        <td style={{ padding: "12px 16px" }}>{data.kyber.encapsulation.p99} ms</td>
                        <td style={{ padding: "12px 16px" }}>[{data.kyber.encapsulation.confidence_interval_95.join(", ")}]</td>
                        <td style={{ padding: "12px 16px", color: "#22c55e", fontWeight: 700 }}>{data.kyber.encapsulation.throughput_per_sec} ops/s</td>
                      </tr>
                    )}
                    {/* ML-KEM decapsulate */}
                    {data.kyber.decapsulation && (
                      <tr style={{ background: "rgba(34,197,94,0.03)" }}>
                        <td style={{ padding: "12px 16px", fontWeight: 600, color: "#22c55e" }}>ML-KEM-768 Decapsulate</td>
                        <td style={{ padding: "12px 16px" }}>{data.kyber.decapsulation.mean} ms</td>
                        <td style={{ padding: "12px 16px" }}>{data.kyber.decapsulation.median} ms</td>
                        <td style={{ padding: "12px 16px" }}>{data.kyber.decapsulation.min} / {data.kyber.decapsulation.max}</td>
                        <td style={{ padding: "12px 16px" }}>{data.kyber.decapsulation.p95} ms</td>
                        <td style={{ padding: "12px 16px" }}>{data.kyber.decapsulation.p99} ms</td>
                        <td style={{ padding: "12px 16px" }}>[{data.kyber.decapsulation.confidence_interval_95.join(", ")}]</td>
                        <td style={{ padding: "12px 16px", color: "#22c55e", fontWeight: 700 }}>{data.kyber.decapsulation.throughput_per_sec} ops/s</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Verdict Card */}
            <div style={{ padding: "24px", borderRadius: "16px", background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.25)", display: "flex", alignItems: "center", gap: "20px" }}>
              <div style={{ width: "48px", height: "48px", borderRadius: "12px", background: "#22c55e22", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Award size={24} color="#22c55e" />
              </div>
              <div>
                <h4 style={{ fontSize: "16px", fontWeight: 700, color: "#22c55e", marginBottom: "4px" }}>
                  Measured in this run
                </h4>
                <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: "1.5" }}>
                  Key generation: {data.comparison.key_gen.winner} was {data.comparison.key_gen.times}× faster. Encrypt: {describe(data.comparison.encryption)}.
                  Decrypt: {describe(data.comparison.decryption)}. The cost is size: the public key grows from {data.rsa.public_key_size_bytes} to {data.kyber.public_key_size_bytes} bytes.
                </p>
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
