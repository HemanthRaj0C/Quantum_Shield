"use client";

import { useState } from "react";
import { AlertTriangle, ShieldCheck, Loader2 } from "lucide-react";
import type { AttackResult } from "@/lib/types";

const STATUS_COLOR = { done: "#06b6d4", broken: "#ef4444", held: "#22c55e" };
const VERDICT_COLOR = { red: "#ef4444", orange: "#eab308", green: "#22c55e" };

/** Everything here comes from the /api/attack response. */
export default function AttackReport({ result }: { result: AttackResult }) {
  const [circuitReady, setCircuitReady] = useState(false);
  const color = VERDICT_COLOR[result.verdict_color];
  const last = result.shor?.attempts.at(-1);
  const box: React.CSSProperties = { padding: "14px", borderRadius: "10px", background: "rgba(0,0,0,0.45)", border: "1px solid var(--border)" };
  const small: React.CSSProperties = { fontSize: "11px", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700, marginBottom: "6px" };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      <div style={{ padding: "18px", borderRadius: "12px", border: `2px solid ${color}`, background: `${color}1f` }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", color }}>
          {result.recovered ? <AlertTriangle size={22} /> : <ShieldCheck size={22} />}
          <strong style={{ fontSize: "17px" }}>{result.verdict}</strong>
        </div>
        <p style={{ fontSize: "13px", marginTop: "6px", color: "var(--text-secondary)" }}>
          {result.explanation} Attack took {result.seconds} s.
        </p>
      </div>

      {result.recovered && (
        <div style={{ ...box, borderColor: "rgba(239,68,68,0.5)" }}>
          <p style={small}>Recovered from the captured bytes</p>
          {Object.entries(result.recovered).map(([k, v]) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: "12px", fontFamily: "monospace", fontSize: "13px" }}>
              <span style={{ color: "var(--text-muted)" }}>{k}</span>
              <span style={{ color: "#ef4444", wordBreak: "break-all", textAlign: "right" }}>{String(v)}</span>
            </div>
          ))}
        </div>
      )}

      {result.steps.map((s, i) => (
        <div key={s.label} style={{ ...box, borderLeft: `4px solid ${STATUS_COLOR[s.status]}` }}>
          <p style={{ ...small, color: STATUS_COLOR[s.status] }}>Step {i + 1}: {s.label}</p>
          <p style={{ fontSize: "13px", lineHeight: 1.6, wordBreak: "break-word" }}>{s.detail}</p>
        </div>
      ))}

      {last && (
        <div style={box}>
          <p style={small}>Measured counts for base a={last.a} ({last.shots} shots, period r={last.r ?? "not found"})</p>
          {last.counts.map((c) => (
            <div key={c.bits} style={{ display: "flex", alignItems: "center", gap: "8px", fontFamily: "monospace", fontSize: "11px" }}>
              <span>{c.bits}</span>
              <span style={{ height: "8px", width: `${(c.count / last.shots) * 100}%`, background: "var(--cyan)", borderRadius: "4px" }} />
              <span style={{ color: "var(--text-muted)" }}>{c.count}</span>
            </div>
          ))}
        </div>
      )}

      {result.circuit && (
        <div style={{ padding: "14px", borderRadius: "10px", background: "#fff", color: "#0f172a", textAlign: "center" }}>
          <p style={{ fontSize: "12px", fontWeight: 800, marginBottom: "8px" }}>
            The circuit that ran: N={result.circuit.n}, a={result.circuit.a}. P(...) boxes are the measurement-controlled phases.
          </p>
          {!circuitReady && (
            <p style={{ fontSize: "12px", color: "#64748b" }}>
              <Loader2 size={14} style={{ animation: "spin 0.7s linear infinite", display: "inline" }} /> Drawing the circuit...
            </p>
          )}
          <div style={{ maxHeight: "520px", overflow: "auto" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/attack/circuit?n=${result.circuit.n}&a=${result.circuit.a}`} alt="Order-finding circuit"
              onLoad={() => setCircuitReady(true)} style={{ maxWidth: "100%", margin: "0 auto" }} />
          </div>
        </div>
      )}

      {result.note && (
        <p style={{ fontSize: "12px", color: "var(--text-muted)", lineHeight: 1.5 }}>
          {result.note}
          {result.classical_check && ` Here trial division found ${result.classical_check.p} × ${result.classical_check.q} in ${result.classical_check.microseconds} µs.`}
        </p>
      )}
    </div>
  );
}
