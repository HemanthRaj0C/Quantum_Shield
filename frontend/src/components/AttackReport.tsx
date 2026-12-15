"use client";

import { useState } from "react";
import { Loader2, ShieldCheck, ShieldX } from "lucide-react";
import type { AttackResult } from "@/lib/types";

const VERDICT_CLASS = { red: "red", orange: "orange", green: "green" };

/** "card_number" -> "Card number" */
export const fieldName = (key: string) => {
  const words = key.replace(/_/g, " ").replace(/\bcvv\b/, "CVV").replace(/\bupi id\b/, "UPI ID");
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** Everything here comes from the /api/attack response. The verdict shows first; `detailed` opens the working. */
export default function AttackReport({ result, detailed = false }: { result: AttackResult; detailed?: boolean }) {
  const [circuitReady, setCircuitReady] = useState(false);
  const last = result.shor?.attempts.at(-1);
  const tone = VERDICT_CLASS[result.verdict_color];

  return (
    <div className="stack">
      <div className="inset reveal" style={{ padding: 20 }}>
        <div className={`row ${tone}`} style={{ gap: 10, flexWrap: "nowrap" }}>
          {result.recovered ? <ShieldX size={24} /> : <ShieldCheck size={24} />}
          <h3>{result.verdict}</h3>
        </div>
        <p className="muted small" style={{ marginTop: 8 }}>
          {result.explanation} Attack took {result.seconds} s.
        </p>
        {result.recovered && (
          <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid var(--line)" }}>
            <p className="faint" style={{ marginBottom: 10 }}>Recovered from the captured bytes</p>
            <dl className="kv stagger">
              {Object.entries(result.recovered).map(([k, v]) => (
                <div key={k} style={{ display: "contents" }}>
                  <dt>{fieldName(k)}</dt>
                  <dd>{String(v)}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>

      <details open={detailed}>
        <summary>How the attack worked</summary>
        <ol className="steps stagger">
          {result.steps.map((s, i) => (
            <li key={s.label} className={s.status}>
              <span className="n">{i + 1}</span>
              <div>
                <p style={{ fontWeight: 600 }}>{s.label}</p>
                <p className="muted small">{s.detail}</p>
              </div>
            </li>
          ))}
        </ol>

        {result.circuit && (
          <figure style={{ margin: "16px 0 0" }}>
            {/* The drawing is black on white, so it sits on its own white sheet. */}
            <div className="circuit" style={{ background: "#fff", borderRadius: 10, padding: 12, maxHeight: 480, overflow: "auto" }}>
              {!circuitReady && (
                <p className="small" style={{ color: "#6e6e73", display: "flex", gap: 8, alignItems: "center" }}>
                  <Loader2 size={14} className="spin" /> Drawing the circuit
                </p>
              )}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/attack/circuit?n=${result.circuit.n}&a=${result.circuit.a}`} alt="Order-finding circuit"
                onLoad={() => setCircuitReady(true)} />
            </div>
            <figcaption className="faint" style={{ marginTop: 8 }}>
              The circuit that ran, for N={result.circuit.n} and a={result.circuit.a}. P(...) boxes are the measurement-controlled phases.
            </figcaption>
          </figure>
        )}

        {last && (
          <div style={{ marginTop: 16 }}>
            <p className="faint" style={{ marginBottom: 8 }}>
              Measured counts for base a={last.a} ({last.shots} shots, period r={last.r ?? "not found"})
            </p>
            {last.counts.map((c) => (
              <div key={c.bits} className="row mono" style={{ gap: 10, flexWrap: "nowrap" }}>
                <span style={{ overflowWrap: "normal" }}>{c.bits}</span>
                <span style={{ height: 6, width: `${(c.count / last.shots) * 100}%`, background: "var(--accent)", borderRadius: 3 }} />
                <span style={{ color: "var(--text-3)" }}>{c.count}</span>
              </div>
            ))}
          </div>
        )}
      </details>

      {result.note && (
        <p className="faint">
          {result.note}
          {result.classical_check && ` Here trial division found ${result.classical_check.p} × ${result.classical_check.q} in ${result.classical_check.microseconds} µs.`}
        </p>
      )}
    </div>
  );
}
