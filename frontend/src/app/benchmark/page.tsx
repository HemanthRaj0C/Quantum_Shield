"use client";

import Pill from "@/components/Pill";
import { useState } from "react";
import { Loader2 } from "lucide-react";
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

/** Keeps algorithm names from breaking at their hyphens. */
function whole(text: string) {
  return text.split(/(RSA-2048|ML-KEM-768)/).map((part, i) => (i % 2 ? <span key={i} className="nowrap">{part}</span> : part));
}

export default function BenchmarkPage() {
  const [sampleSize, setSampleSize] = useState<number>(100);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<BenchmarkResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  const rows: [string, MetricStats | undefined][] = data
    ? [["RSA-2048 encrypt", data.rsa.encryption], ["RSA-2048 decrypt", data.rsa.decryption],
       ["ML-KEM-768 encapsulate", data.kyber.encapsulation], ["ML-KEM-768 decapsulate", data.kyber.decapsulation]]
    : [];

  return (
    <>
      <main className="page">
        <header className="page-head">
          <h1>{whole("RSA-2048 and ML-KEM-768, timed")}</h1>
          <p>Synthetic UPI transactions run through both, on this machine, when you press the button.</p>
        </header>

        <div className="row" style={{ marginBottom: 24 }}>
          <div className="segmented" aria-label="Sample size">
            <Pill />
            {SAMPLE_SIZES.map(({ n, label }) => (
              <button key={n} className="tab-btn" title={label} aria-pressed={sampleSize === n} disabled={loading} onClick={() => setSampleSize(n)}>
                {n} runs
              </button>
            ))}
          </div>
          <button className="btn" onClick={runBenchmark} disabled={loading}>
            {loading ? <><Loader2 size={15} className="spin" /> Running {sampleSize}</> : "Run Benchmark"}
          </button>
        </div>

        {error && <p className="error">{error}. Check that the backend is running.</p>}
        {!data && !loading && <div className="card empty">No numbers yet. They are measured when you run the benchmark.</div>}
        {loading && <div className="card empty">Measuring key generation, encryption and decryption.</div>}

        {data && !loading && (
          <div className="stack">
            <section className="card">
              <h2>Measured in this run</h2>
              <p style={{ marginTop: 10, fontSize: 17, maxWidth: 760 }}>
                {whole(`Key generation: ${data.comparison.key_gen.winner} was ${data.comparison.key_gen.times}× faster. Encrypt: ${describe(data.comparison.encryption)}. Decrypt: ${describe(data.comparison.decryption)}.`)}
              </p>
              <p className="muted" style={{ marginTop: 8 }}>
                The cost is size. The public key grows from {data.rsa.public_key_size_bytes} to {data.kyber.public_key_size_bytes} bytes.
                ML-KEM-768 is NIST category {data.kyber.nist_category}.
              </p>
            </section>

            <section className="cols-3">
              {data.chart_data.map((row) => (
                <div key={row.metric} className="card" style={{ padding: 18 }}>
                  <p className="small" style={{ fontWeight: 600, marginBottom: 8 }}>{row.metric}</p>
                  <div style={{ width: "100%", height: 220 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={[row]} margin={{ top: 4, right: 0, left: -16, bottom: 0 }}>
                        <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.08)" />
                        <XAxis dataKey="metric" tick={false} axisLine={false} height={4} />
                        <YAxis tick={{ fontSize: 11, fill: "#7f8198" }} axisLine={false} tickLine={false} />
                        <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} contentStyle={{ background: "#16161d", border: 0, borderRadius: 10, color: "#f5f5f7" }} />
                        <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                        <Bar dataKey="RSA-2048" fill="#7f8198" minPointSize={2} radius={[4, 4, 0, 0]} />
                        <Bar dataKey="ML-KEM-768" fill="#bab6ff" minPointSize={2} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ))}
            </section>

            <section className="card" style={{ overflowX: "auto" }}>
              <h3 style={{ marginBottom: 8 }}>Timing detail, in milliseconds</h3>
              <table className="table">
                <thead>
                  <tr>
                    {["Operation", "Mean", "Median", "Min / max", "95th", "99th", "95% confidence", "Per second"].map((h) => <th key={h}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([name, m]) => m && (
                    <tr key={name}>
                      <td>{name}</td>
                      <td>{m.mean}</td>
                      <td>{m.median}</td>
                      <td>{m.min} / {m.max}</td>
                      <td>{m.p95}</td>
                      <td>{m.p99}</td>
                      <td>{m.confidence_interval_95.join(" to ")}</td>
                      <td>{m.throughput_per_sec.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        )}
      </main>
    </>
  );
}
