"use client"

import Link from "next/link";
import Navbar from "@/components/Navbar";
import CursorGrid from "@/components/react-bits/CursorGrid";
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
  Radio,
} from "lucide-react";

/* ─── Static Data ───────────────────────────────────────────────────────── */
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
      "Simulate a live UPI transaction encrypted with RSA-2048, Kyber-768, or hybrid mode. Intercept and analyze ciphertext on the wire.",
    href: "/gateway",
    badge: "Core Gateway",
    badgeColor: "#06b6d4",
    delay: "fade-up-1",
  },
  {
    icon: Radio,
    title: "Live Interceptor (QR Flow)",
    description:
      "Two-device live demonstration: scan QR code with a mobile phone, send payment, and watch the laptop dashboard intercept and crack it live.",
    href: "/live",
    badge: "Showstopper",
    badgeColor: "#22c55e",
    delay: "fade-up-2",
  },
  {
    icon: Zap,
    title: "Attack Visualizer",
    description:
      "Step-by-step execution of Shor's Algorithm against RSA and Kyber. Inspect the actual 8-qubit Qiskit quantum circuit diagram.",
    href: "/attack",
    badge: "Quantum Attack",
    badgeColor: "#ef4444",
    delay: "fade-up-3",
  },
  {
    icon: BarChart3,
    title: "Benchmark Dashboard",
    description:
      "Run 1,000 transactions through both algorithms. Interactive charts comparing key generation time, throughput, and P95 latency variance.",
    href: "/benchmark",
    badge: "Performance",
    badgeColor: "#a855f7",
    delay: "fade-up-4",
  },
  {
    icon: Activity,
    title: "Unified Migration Hub",
    description:
      "Audit any cryptographic algorithm, view the 5-phase NIST migration roadmap, inspect 1-line Drop-in SDK code diffs, and export PDF compliance reports.",
    href: "/migrate",
    badge: "Migration & Audit",
    badgeColor: "#f97316",
    delay: "fade-up-5",
  },
  {
    icon: FileText,
    title: "PDF Audit Report",
    description:
      "Generate an executive compliance report containing vulnerability assessment, risk level, replacement rationale, and implementation timeline.",
    href: "/migrate",
    badge: "Compliance",
    badgeColor: "#94a3b8",
    delay: "fade-up-1",
  },
];

const timeline = [
  {
    year: "2019",
    event: "NIST initiates Post-Quantum Cryptography standardization process",
    status: "done",
  },
  {
    year: "2022",
    event: "CRYSTALS-Kyber selected as primary public-key encryption standard candidate",
    status: "done",
  },
  {
    year: "Aug 2024",
    event: "NIST FIPS 203 finalized — Kyber officially published as ML-KEM standard",
    status: "done",
    highlight: true,
  },
  {
    year: "2025",
    event: "Major cloud providers (Google, Cloudflare) deploy hybrid TLS with Kyber in production",
    status: "done",
  },
  {
    year: "2030–35",
    event: "Estimated emergence of Cryptographically Relevant Quantum Computers (CRQC)",
    status: "future",
  },
  {
    year: "Post-CRQC",
    event: "RSA-2048 broken — pre-migration harvested data retroactively readable",
    status: "danger",
  },
];

export default function Home() {
  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-base)", position: "relative" }}>
      {/* Full Screen Interactive Cursor Grid Background */}
      <div style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none" }}>
        <CursorGrid
          cellSize={65}
          color="#06b5d43f"
          radius={140}
          falloff="smooth"
          holdTime={200}
          fadeDuration={350}
          lineWidth={1}
          maxOpacity={0.85}
          fillOpacity={0.06}
          gridOpacity={0.12}
          cellRadius={0}
          clickPulse
          pulseSpeed={1200}
        />
      </div>

      <Navbar />

      {/* ── HERO ────────────────────────────────────────────────────────── */}
      <section
        style={{
          position: "relative",
          padding: "96px 24px 80px",
          textAlign: "center",
          overflow: "hidden",
        }}
      >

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
            zIndex: 0,
          }}
        />

        <div style={{ maxWidth: "860px", margin: "0 auto", position: "relative", zIndex: 1 }}>
          <div className="fade-up" style={{ marginBottom: "24px" }}>
            <span className="badge badge-cyan">
              <span className="status-indicator cyan" style={{ width: "6px", height: "6px" }} />
              NIST FIPS 203 — August 2024 Standard
            </span>
          </div>

          <h1
            className="fade-up-1"
            style={{ fontSize: "clamp(36px, 6vw, 72px)", marginBottom: "24px" }}
          >
            Post-Quantum Cryptography{" "}
            <span className="gradient-text">Migration Framework</span>
            <br />
            for Payment Gateway Architecture
          </h1>

          <p
            className="fade-up-2"
            style={{
              fontSize: "18px",
              lineHeight: "1.7",
              color: "var(--text-secondary)",
              maxWidth: "640px",
              margin: "0 auto 40px",
            }}
          >
            QuantumShield demonstrates how CRYSTALS-Kyber-768 protects financial transactions from Shor&apos;s Algorithm and provides financial institutions with a seamless migration layer.
          </p>

          <div
            className="fade-up-3"
            style={{
              display: "flex",
              gap: "16px",
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            <Link href="/live" className="btn-primary">
              Launch Live QR Demo
              <ArrowRight size={18} />
            </Link>
            <Link href="/attack" className="btn-outline">
              Inspect Quantum Attack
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
            <div>
              <div className="badge badge-red" style={{ marginBottom: "20px" }}>
                <AlertTriangle size={12} />
                Harvest Now, Decrypt Later Threat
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
                Legacy payment channels rely on RSA-2048 encryption. A quantum computer executing Shor&apos;s Algorithm factors the RSA modulus in polynomial time, recovering private keys and exposing payload data.
              </p>
              <p
                style={{
                  color: "var(--text-secondary)",
                  lineHeight: "1.7",
                  marginBottom: "24px",
                }}
              >
                Adversaries are actively storing encrypted financial traffic today to decrypt retroactively once quantum hardware matures. Migration must occur prior to quantum readiness.
              </p>
              <Link href="/attack" className="btn-outline" style={{ width: "fit-content" }}>
                Inspect Quantum Attack Mechanics <ArrowRight size={16} />
              </Link>
            </div>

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
                    "~4,000 logical qubits required",
                    "Deprecated by NIST",
                  ],
                },
                {
                  algo: "CRYSTALS-Kyber-768",
                  qSec: "184 bits",
                  status: "QUANTUM SAFE",
                  color: "#22c55e",
                  glow: "rgba(34,197,94,0.15)",
                  items: [
                    "Based on Module-LWE hardness problem",
                    "Immune to Shor's QFT period-finding",
                    "NIST FIPS 203 finalized August 2024",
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
                    Quantum Security Margin: {item.qSec}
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
              Framework Architecture & Features
            </h2>
            <p style={{ color: "var(--text-secondary)", fontSize: "16px" }}>
              Comprehensive tooling for evaluating, benchmarking, and executing post-quantum migration.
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
                    className="feature-arrow"
                    style={{
                      marginTop: "16px",
                      color: f.badgeColor,
                      fontSize: "13px",
                      fontWeight: 600,
                    }}
                  >
                    Open View <ArrowRight size={14} />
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
              PQC Migration Timeline
            </h2>
            <p style={{ color: "var(--text-secondary)" }}>
              Global standardization trajectory and infrastructure transition schedule.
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
                        Engine implements NIST FIPS 203
                      </span>
                    )}
                    {isDanger && (
                      <span
                        className="badge badge-red"
                        style={{ marginTop: "8px", display: "inline-flex" }}
                      >
                        <AlertTriangle size={11} />
                        Harvest Now — Decrypt Later Active Risk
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
          <h2 style={{ fontSize: "28px", marginBottom: "12px" }}>
            Execute Interactive Demonstration
          </h2>
          <p
            style={{
              color: "var(--text-secondary)",
              marginBottom: "32px",
              lineHeight: "1.6",
            }}
          >
            Scan with a mobile phone, observe live payload interception, and evaluate post-quantum mitigation performance.
          </p>
          <Link href="/live" className="btn-primary">
            Open Live Interceptor <ArrowRight size={18} />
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
        QuantumShield — Powered by CRYSTALS-Kyber-768 (NIST FIPS 203) · Qiskit · Flask
      </footer>
    </div>
  );
}
