import Link from "next/link";
import Navbar from "@/components/Navbar";
import {
  Shield,
  Zap,
  Activity,
  Lock,
  AlertTriangle,
  ArrowRight,
  ChevronRight,
  Cpu,
  FileText,
  BarChart3,
} from "lucide-react";

/* ─── Static data (no API call needed on landing) ──────────────────────── */
const stats = [
  { label: "Transactions Analyzed",   value: "1,000",    unit: "UPI/NEFT/IMPS",   color: "#06b6d4" },
  { label: "Kyber Key Gen Speed",      value: "40×",      unit: "faster than RSA", color: "#22c55e" },
  { label: "Quantum Security",         value: "184",      unit: "bits (Kyber-768)",color: "#a855f7" },
  { label: "RSA Quantum Security",     value: "0",        unit: "bits — BROKEN",   color: "#ef4444" },
];

const features = [
  {
    icon: Lock,
    title: "Payment Gateway",
    description:
      "Send a live UPI transaction encrypted with RSA-2048, Kyber-768, or hybrid mode. Watch an attacker try to crack it in real time.",
    href: "/gateway",
    badge: "Core Demo",
    badgeColor: "#06b6d4",
    delay: "fade-up-1",
  },
  {
    icon: Zap,
    title: "Attack Simulator",
    description:
      "Shor's Algorithm attacks both RSA and Kyber step by step. RSA falls. Kyber stands. See the actual quantum circuit diagram.",
    href: "/attack",
    badge: "Quantum Attack",
    badgeColor: "#ef4444",
    delay: "fade-up-2",
  },
  {
    icon: BarChart3,
    title: "Benchmark Dashboard",
    description:
      "Run 1,000 transactions through both algorithms. Live charts comparing key gen time, encryption speed, throughput, and P95 latency.",
    href: "/benchmark",
    badge: "Performance",
    badgeColor: "#a855f7",
    delay: "fade-up-3",
  },
  {
    icon: AlertTriangle,
    title: "Vulnerability Scanner",
    description:
      "Input any algorithm — RSA, ECDSA, AES-128, SHA-1 — and get an instant quantum risk classification with recommended PQC replacement.",
    href: "/scanner",
    badge: "Risk Analysis",
    badgeColor: "#f97316",
    delay: "fade-up-4",
  },
  {
    icon: Activity,
    title: "Migration Wizard",
    description:
      "5-step migration plan from any classical algorithm to its NIST-approved quantum-safe replacement. Export as PDF for compliance.",
    href: "/migrate",
    badge: "Migration Layer",
    badgeColor: "#22c55e",
    delay: "fade-up-5",
  },
  {
    icon: FileText,
    title: "PDF Report",
    description:
      "Generate a professional compliance report with vulnerability assessment, risk level, and phased migration roadmap. One click.",
    href: "/migrate",
    badge: "Export",
    badgeColor: "#94a3b8",
    delay: "fade-up-1",
  },
];

const timeline = [
  {
    year: "2019",
    event: "NIST begins post-quantum standardization process",
    status: "done",
  },
  {
    year: "2022",
    event: "CRYSTALS-Kyber selected as primary KEM candidate",
    status: "done",
  },
  {
    year: "Aug 2024",
    event: "NIST FIPS 203 finalized — Kyber becomes ML-KEM standard",
    status: "done",
    highlight: true,
  },
  {
    year: "2025",
    event: "Google, Cloudflare deploy hybrid TLS with Kyber in production",
    status: "done",
  },
  {
    year: "2030–35",
    event: "Cryptographically Relevant Quantum Computer (CRQC) estimated",
    status: "future",
  },
  {
    year: "After CRQC",
    event: "RSA-2048 broken — all pre-migration data retroactively readable",
    status: "danger",
  },
];

/* ─── Page ──────────────────────────────────────────────────────────────── */
export default function Home() {
  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-base)" }}>
      <div className="scan-line" />
      <Navbar />

      {/* ── HERO ────────────────────────────────────────────────────────── */}
      <section
        className="grid-bg"
        style={{
          position: "relative",
          padding: "96px 24px 80px",
          textAlign: "center",
          overflow: "hidden",
        }}
      >
        {/* Radial glow behind text */}
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -60%)",
            width: "600px",
            height: "600px",
            background:
              "radial-gradient(ellipse, rgba(6,182,212,0.12) 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />

        <div style={{ maxWidth: "860px", margin: "0 auto", position: "relative" }}>
          {/* NIST badge */}
          <div className="fade-up" style={{ marginBottom: "24px" }}>
            <span className="badge badge-cyan">
              <span className="pulse-dot cyan" style={{ width: "6px", height: "6px" }} />
              NIST FIPS 203 — August 2024
            </span>
          </div>

          {/* Headline */}
          <h1
            className="fade-up-1"
            style={{ fontSize: "clamp(36px, 6vw, 72px)", marginBottom: "24px" }}
          >
            Quantum-Safe{" "}
            <span className="gradient-text">Payment Security</span>
            <br />
            for the Post-Quantum Era
          </h1>

          {/* Sub */}
          <p
            className="fade-up-2"
            style={{
              fontSize: "18px",
              lineHeight: "1.7",
              color: "var(--text-secondary)",
              maxWidth: "620px",
              margin: "0 auto 40px",
            }}
          >
            QuantumShield demonstrates how CRYSTALS-Kyber-768 protects UPI
            transactions from Shor&apos;s Algorithm — and gives banks a practical
            path to migrate before quantum computers arrive.
          </p>

          {/* CTA buttons */}
          <div
            className="fade-up-3"
            style={{
              display: "flex",
              gap: "16px",
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            <Link href="/gateway" className="btn-primary">
              Try Payment Gateway
              <ArrowRight size={18} />
            </Link>
            <Link href="/attack" className="btn-outline">
              See Quantum Attack
              <ChevronRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── STAT CARDS ──────────────────────────────────────────────────── */}
      <section style={{ padding: "0 24px 80px" }}>
        <div
          style={{
            maxWidth: "1280px",
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "16px",
          }}
        >
          {stats.map((s, i) => (
            <div
              key={s.label}
              className={`glass glass-hover fade-up-${i + 1}`}
              style={{ padding: "28px 24px", textAlign: "center" }}
            >
              <div
                style={{
                  fontSize: "clamp(32px, 4vw, 48px)",
                  fontWeight: 800,
                  color: s.color,
                  letterSpacing: "-0.03em",
                  lineHeight: 1,
                  marginBottom: "6px",
                  textShadow: `0 0 24px ${s.color}55`,
                }}
              >
                {s.value}
              </div>
              <div
                style={{
                  fontSize: "13px",
                  color: "var(--text-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  marginBottom: "4px",
                }}
              >
                {s.unit}
              </div>
              <div
                style={{
                  fontSize: "14px",
                  color: "var(--text-secondary)",
                  fontWeight: 500,
                }}
              >
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── THREAT CONTEXT ──────────────────────────────────────────────── */}
      <section style={{ padding: "0 24px 80px" }}>
        <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
          <div
            className="glass"
            style={{
              padding: "48px",
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "48px",
              alignItems: "center",
            }}
          >
            {/* Left — Text */}
            <div>
              <div className="badge badge-red" style={{ marginBottom: "20px" }}>
                <AlertTriangle size={12} />
                Harvest Now, Decrypt Later
              </div>
              <h2 style={{ fontSize: "32px", marginBottom: "16px" }}>
                The Quantum Threat to{" "}
                <span style={{ color: "var(--red)" }}>RSA-2048</span>
              </h2>
              <p
                style={{
                  color: "var(--text-secondary)",
                  lineHeight: "1.7",
                  marginBottom: "16px",
                }}
              >
                Every UPI transaction today is encrypted with RSA-2048. A
                quantum computer running Shor&apos;s Algorithm can factor the
                RSA modulus in hours — recovering the private key and
                decrypting every intercepted transaction.
              </p>
              <p
                style={{
                  color: "var(--text-secondary)",
                  lineHeight: "1.7",
                  marginBottom: "24px",
                }}
              >
                Attackers are already collecting encrypted traffic today
                to decrypt it later — known as the{" "}
                <strong style={{ color: "var(--orange)" }}>
                  &quot;Harvest Now, Decrypt Later&quot;
                </strong>{" "}
                threat. Banks must migrate before quantum computers arrive.
              </p>
              <Link href="/attack" className="btn-outline" style={{ width: "fit-content" }}>
                Simulate the Attack <ArrowRight size={16} />
              </Link>
            </div>

            {/* Right — RSA vs Kyber comparison */}
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {[
                {
                  algo: "RSA-2048",
                  qSec: "0 bits",
                  status: "VULNERABLE",
                  color: "#ef4444",
                  glow: "rgba(239,68,68,0.15)",
                  items: [
                    "Broken by Shor's Algorithm",
                    "~4000 logical qubits needed",
                    "NIST deprecated — do not use",
                  ],
                },
                {
                  algo: "CRYSTALS-Kyber-768",
                  qSec: "184 bits",
                  status: "QUANTUM SAFE",
                  color: "#22c55e",
                  glow: "rgba(34,197,94,0.15)",
                  items: [
                    "Based on Module-LWE problem",
                    "No quantum algorithm can break LWE",
                    "NIST FIPS 203 — finalized Aug 2024",
                  ],
                },
              ].map((item) => (
                <div
                  key={item.algo}
                  style={{
                    padding: "20px",
                    borderRadius: "12px",
                    background: item.glow,
                    border: `1px solid ${item.color}33`,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "12px",
                    }}
                  >
                    <span style={{ fontWeight: 700, fontSize: "15px" }}>
                      {item.algo}
                    </span>
                    <span
                      className="badge"
                      style={{
                        background: `${item.color}22`,
                        color: item.color,
                        border: `1px solid ${item.color}44`,
                      }}
                    >
                      {item.status}
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: "13px",
                      color: item.color,
                      fontWeight: 600,
                      marginBottom: "10px",
                    }}
                  >
                    Quantum security: {item.qSec}
                  </div>
                  <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
                    {item.items.map((it) => (
                      <li
                        key={it}
                        style={{
                          fontSize: "13px",
                          color: "var(--text-secondary)",
                          padding: "3px 0",
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                        }}
                      >
                        <span
                          style={{
                            width: "4px",
                            height: "4px",
                            borderRadius: "50%",
                            background: item.color,
                            flexShrink: 0,
                          }}
                        />
                        {it}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURES GRID ───────────────────────────────────────────────── */}
      <section style={{ padding: "0 24px 80px" }}>
        <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "48px" }}>
            <h2 style={{ fontSize: "clamp(24px, 4vw, 40px)", marginBottom: "12px" }}>
              Complete Migration Framework
            </h2>
            <p style={{ color: "var(--text-secondary)", fontSize: "16px" }}>
              Every tool a bank needs to understand, demonstrate, and execute
              the quantum migration.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: "20px",
            }}
          >
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <Link
                  key={f.href + f.title}
                  href={f.href}
                  className={`glass glass-hover ${f.delay}`}
                  style={{
                    padding: "28px",
                    display: "block",
                    textDecoration: "none",
                    color: "inherit",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      marginBottom: "16px",
                    }}
                  >
                    <div
                      style={{
                        width: "44px",
                        height: "44px",
                        borderRadius: "12px",
                        background: `${f.badgeColor}18`,
                        border: `1px solid ${f.badgeColor}33`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon size={22} color={f.badgeColor} />
                    </div>
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        color: f.badgeColor,
                        textTransform: "uppercase",
                        letterSpacing: "0.08em",
                        padding: "3px 10px",
                        borderRadius: "9999px",
                        background: `${f.badgeColor}15`,
                        border: `1px solid ${f.badgeColor}30`,
                      }}
                    >
                      {f.badge}
                    </span>
                  </div>
                  <h3
                    style={{
                      fontSize: "18px",
                      fontWeight: 700,
                      marginBottom: "10px",
                    }}
                  >
                    {f.title}
                  </h3>
                  <p
                    style={{
                      fontSize: "14px",
                      color: "var(--text-secondary)",
                      lineHeight: "1.6",
                    }}
                  >
                    {f.description}
                  </p>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      marginTop: "16px",
                      color: f.badgeColor,
                      fontSize: "13px",
                      fontWeight: 600,
                    }}
                  >
                    Explore <ArrowRight size={14} />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── TIMELINE ────────────────────────────────────────────────────── */}
      <section style={{ padding: "0 24px 80px" }}>
        <div style={{ maxWidth: "800px", margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "48px" }}>
            <h2 style={{ fontSize: "clamp(24px, 4vw, 36px)", marginBottom: "12px" }}>
              The PQC Migration Timeline
            </h2>
            <p style={{ color: "var(--text-secondary)" }}>
              Why this matters NOW — not in 2035.
            </p>
          </div>

          <div
            className="glass"
            style={{ padding: "40px 48px" }}
          >
            {timeline.map((item, i) => {
              const isHighlight = item.highlight;
              const isDanger    = item.status === "danger";
              const isFuture    = item.status === "future";
              const dotColor    = isDanger ? "#ef4444" : isHighlight ? "#06b6d4" : isFuture ? "#f97316" : "#22c55e";

              return (
                <div
                  key={i}
                  className="step-line"
                  style={{ marginBottom: "28px" }}
                >
                  {/* Dot */}
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      top: "4px",
                      width: "22px",
                      height: "22px",
                      borderRadius: "50%",
                      background: `${dotColor}22`,
                      border: `2px solid ${dotColor}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <div
                      style={{
                        width: "6px",
                        height: "6px",
                        borderRadius: "50%",
                        background: dotColor,
                      }}
                    />
                  </div>

                  <div>
                    <span
                      style={{
                        fontSize: "12px",
                        fontWeight: 700,
                        color: dotColor,
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                      }}
                    >
                      {item.year}
                    </span>
                    <p
                      style={{
                        marginTop: "4px",
                        fontSize: "15px",
                        color: isDanger
                          ? "#ef4444"
                          : isHighlight
                          ? "var(--text-primary)"
                          : "var(--text-secondary)",
                        fontWeight: isHighlight || isDanger ? 600 : 400,
                        lineHeight: "1.5",
                      }}
                    >
                      {item.event}
                    </p>
                    {isHighlight && (
                      <span
                        className="badge badge-cyan"
                        style={{ marginTop: "8px", display: "inline-flex" }}
                      >
                        <Cpu size={11} />
                        This project implements FIPS 203
                      </span>
                    )}
                    {isDanger && (
                      <span
                        className="badge badge-red"
                        style={{ marginTop: "8px", display: "inline-flex" }}
                      >
                        <AlertTriangle size={11} />
                        Harvest Now — Decrypt Later threat active NOW
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── FOOTER CTA ──────────────────────────────────────────────────── */}
      <section
        style={{
          padding: "60px 24px",
          textAlign: "center",
          borderTop: "1px solid var(--border)",
        }}
      >
        <div style={{ maxWidth: "600px", margin: "0 auto" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "16px",
              background: "linear-gradient(135deg, #06b6d4, #0891b2)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 24px",
              boxShadow: "0 0 32px rgba(6,182,212,0.35)",
            }}
          >
            <Shield size={28} color="#020817" />
          </div>
          <h2 style={{ fontSize: "28px", marginBottom: "12px" }}>
            Start the Live Demo
          </h2>
          <p
            style={{
              color: "var(--text-secondary)",
              marginBottom: "32px",
              lineHeight: "1.6",
            }}
          >
            Send a real UPI transaction. Watch RSA get cracked. Watch Kyber hold.
            All in your browser, right now.
          </p>
          <Link href="/gateway" className="btn-primary">
            Open Payment Gateway <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      <footer
        style={{
          padding: "24px",
          textAlign: "center",
          borderTop: "1px solid var(--border)",
          color: "var(--text-muted)",
          fontSize: "13px",
        }}
      >
        QuantumShield — Built with CRYSTALS-Kyber-768 (NIST FIPS 203) · Qiskit · Flask
      </footer>
    </div>
  );
}
