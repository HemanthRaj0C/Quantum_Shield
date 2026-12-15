"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeftRight, Crosshair, Gauge, Loader2, Network } from "lucide-react";
import Pill from "@/components/Pill";
import CursorGrid from "@/components/react-bits/CursorGrid";
import { getJson, postJson } from "@/lib/client";
import { seal, type Mode, type PublicKey } from "@/lib/envelope";
import type { AttackResult } from "@/lib/types";

const LOCKS: { mode: Mode; name: string; about: string }[] = [
  { mode: "classical", name: "Tiny RSA", about: "Stands in for the RSA that payments rely on today" },
  { mode: "quantum_safe", name: "ML-KEM-768", about: "NIST's post-quantum standard, FIPS 203" },
];

const PAGES = [
  { href: "/gateway", title: "Gateway", about: "Pay from this laptop or a phone, then attack the captured bytes.", Icon: Network },
  { href: "/attack", title: "Attack", about: "Run Shor's algorithm on a captured payment and see the circuit.", Icon: Crosshair },
  { href: "/benchmark", title: "Benchmarks", about: "Time RSA-2048 against ML-KEM-768 on this machine.", Icon: Gauge },
  { href: "/migrate", title: "Migration", about: "Review captures, switch the proxy, audit an algorithm, export a PDF.", Icon: ArrowLeftRight },
];

const TIMELINE: [string, string, string][] = [
  ["2019", "NIST starts standardising post-quantum cryptography.", ""],
  ["2022", "CRYSTALS-Kyber is selected.", ""],
  ["August 2024", "FIPS 203 publishes it as ML-KEM.", "now"],
  ["2025", "Google and Cloudflare run hybrid post-quantum TLS in production.", ""],
  ["After 2030", "NIST deprecates RSA-2048, and disallows it after 2035.", ""],
  ["Unknown", "A quantum computer able to break RSA-2048. Traffic recorded before then could be read.", "risk"],
];

/** A padlock that opens when the lock is broken and stays shut when it holds. */
function Lock({ open }: { open: boolean }) {
  return (
    <svg className={open ? "lock open" : "lock"} viewBox="0 0 64 64" fill="none" aria-hidden>
      <path className="shackle" d="M21 28v-7a11 11 0 0 1 22 0v7" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
      <rect x="12" y="28" width="40" height="29" rx="9" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="3" />
      <circle cx="32" cy="41" r="3.6" fill="currentColor" /><path d="M32 43v6" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}

/** One random payment, sealed twice, both attacked for real. */
function TwoLocks() {
  const [running, setRunning] = useState(false);
  const [card, setCard] = useState<string | null>(null);
  const [results, setResults] = useState<Partial<Record<Mode, AttackResult>>>({});
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setRunning(true);
    setError(null);
    setResults({});
    setCard(null);
    try {
      const sample = await getJson<{ sender_name: string; card_number: string; amount: number }>("/api/sample-payment");
      const payment = { sender_name: sample.sender_name, card_number: sample.card_number, amount: sample.amount };
      setCard(sample.card_number);
      const attacked = await Promise.all(LOCKS.map(async ({ mode }) => {
        const key = await getJson<PublicKey>(`/api/channel/key?mode=${mode}`);
        return [mode, await postJson<AttackResult>("/api/attack", { envelope: seal(payment, key) })] as const;
      }));
      setResults(Object.fromEntries(attacked));
    } catch {
      setError("The comparison could not run. Start the Flask backend on port 5000, then try again.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <section aria-live="polite">
      <p className="center muted" style={{ minHeight: 24, marginBottom: 14 }}>
        {card ? <>Test card sent: <span className="mono" style={{ fontSize: 15, color: "var(--text)" }}>{card}</span></> : "A random test card, locked two ways."}
      </p>
      <div className="cols-2">
        {LOCKS.map(({ mode, name, about }, i) => {
          const r = results[mode];
          const taken = r?.recovered?.card_number;
          return (
            <div key={mode} data-glow className={`card lift center${running && !r ? " busy" : ""}${r ? (taken ? " is-broken" : " is-held") : ""}`} style={{ padding: "34px 24px 30px" }}>
              <Lock open={Boolean(taken)} />
              <h3>{name}</h3>
              <p className="faint" style={{ marginTop: 4 }}>{about}</p>
              <div style={{ minHeight: 96, display: "flex", flexDirection: "column", justifyContent: "center", gap: 6, marginTop: 8 }}>
                {r ? (
                  <div className="reveal" style={{ animationDelay: `${i * 220}ms` }}>
                    <p className={taken ? "red" : "green"} style={{ fontSize: 30, fontWeight: 600, letterSpacing: "-0.02em" }}>
                      {taken ? "Broken" : r.verdict_color === "green" ? "Held" : "Not broken this run"}
                    </p>
                    <p className="small muted">
                      {taken ? <>The attacker read <span className="mono">{taken}</span></> : "The attacker recovered nothing"}
                    </p>
                  </div>
                ) : running ? (
                  <p className="muted small"><Loader2 size={15} className="spin" style={{ display: "inline", marginRight: 8 }} />Attacking</p>
                ) : (
                  <p style={{ fontSize: 26, color: "var(--text-3)", letterSpacing: "-0.015em" }}>Not attacked yet</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="center" style={{ marginTop: 20 }}>
        <button className="btn" onClick={run} disabled={running}>
          {running ? "Running Shor's on a simulator" : "Attack both"}
        </button>
        {error && <p className="error" style={{ marginTop: 12 }}>{error}</p>}
        <p className="faint" style={{ marginTop: 12 }}>The RSA key here is tiny so a simulator can factor it. RSA-2048 has not been broken.</p>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="home">
      <div className="grid-layer" aria-hidden>
        <CursorGrid cellSize={56} color="#bab6ff" maxOpacity={0.13} fillOpacity={0.011} gridOpacity={0.025} />
      </div>
      <main className="page above-grid" style={{ maxWidth: 880, paddingTop: 84 }}>
        <header className="center" style={{ marginBottom: 52 }}>
          <h1 className="hero-title">One payment. Two locks.</h1>
          <p className="muted" style={{ fontSize: 19, maxWidth: 540, margin: "20px auto 0" }}>
            QuantumShield moves payment traffic to post-quantum cryptography, and shows why it should.
          </p>
        </header>

        <TwoLocks />

        <section className="on-scroll" style={{ marginTop: 112 }}>
          <h2 style={{ marginBottom: 18 }}>Look closer</h2>
          <div className="card menu">
            <Pill hover items=".menu-row" />
            {PAGES.map(({ href, title, about, Icon }) => (
              <Link key={href} href={href} className="menu-row">
                <span className="ico"><Icon size={19} strokeWidth={1.7} /></span>
                <span>
                  <strong>{title}</strong>
                  <span className="muted small">{about}</span>
                </span>
                <span aria-hidden className="chev">›</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="on-scroll" style={{ marginTop: 96 }}>
          <h2 style={{ marginBottom: 12 }}>Why move now</h2>
          <p className="muted" style={{ maxWidth: 600, marginBottom: 22 }}>
            An eavesdropper can record encrypted traffic today and open it later, if a large enough quantum computer is ever built.
          </p>
          <div className="card timeline">
            <Pill hover items=".t-row" />
            {TIMELINE.map(([when, what, tone]) => (
              <div key={when} className={`t-row ${tone}`}>
                <b>{when}</b>
                <span className="t-dot" aria-hidden />
                <span className="muted">{what}</span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
