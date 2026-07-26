"use client";

import { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import { QRCodeCanvas } from "qrcode.react";
import {
  QrCode, Shield, Lock, AlertTriangle, Layers, Radio, CheckCircle,
  Eye, RefreshCw, Cpu, Skull, ArrowRight, Loader2
} from "lucide-react";

interface TransactionResult {
  transaction: {
    sender_name: string;
    sender_account: string;
    receiver_name: string;
    receiver_account: string;
    amount: number;
    timestamp: string;
    bank: string;
    transaction_type: string;
  };
  encryption_algorithm: string;
  encrypted_packet?: string;
  encryption_time_ms?: number;
  total_encryption_time_ms?: number;
  encryption_layers?: {
    layer_1: { algorithm: string; role: string; encrypted_packet: string; time_ms: number; status: string };
    layer_2: { algorithm: string; role: string; ciphertext: string; time_ms: number; status: string };
  };
  attacker: {
    intercepted: boolean;
    attack_algorithm: string;
    attack_success: boolean;
    decrypted_data?: {
      sender_name: string;
      sender_account: string;
      receiver_name: string;
      receiver_account: string;
      amount: number;
      timestamp: string;
    } | null;
    verdict: string;
    verdict_color: string;
    message: string;
    steps?: Array<{ step: number; label: string; detail: string; status: string }>;
  };
}

interface SessionState {
  session_id: string;
  mode: "classical" | "hybrid" | "quantum_safe";
  transactions: TransactionResult[];
}

const MODES = [
  { id: "classical" as const, label: "RSA-2048", color: "#ef4444", desc: "Current Standard — Quantum Vulnerable" },
  { id: "hybrid" as const, label: "Hybrid Mode", color: "#f97316", desc: "RSA + Kyber — NIST Migration Strategy" },
  { id: "quantum_safe" as const, label: "Kyber-768", color: "#22c55e", desc: "NIST FIPS 203 — Quantum Safe" },
];

export default function LiveDemoPage() {
  const [session, setSession] = useState<SessionState | null>(null);
  const [payUrl, setPayUrl] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [lastTxnIndex, setLastTxnIndex] = useState<number>(-1);

  // Initialize session
  useEffect(() => {
    async function initSession() {
      try {
        const [res, ipRes] = await Promise.all([
          fetch("/api/session/create", { method: "POST" }),
          fetch("/api/system/ip").then((r) => r.json()).catch(() => ({ local_ip: null })),
        ]);
        if (!res.ok) throw new Error("Failed to initialize live session");
        const data = await res.json();
        setSession({
          session_id: data.session_id,
          mode: data.mode,
          transactions: [],
        });

        // Compute QR URL:
        // For local development on localhost, automatically resolve the machine's LAN IP
        // so mobile phones on the same Wi-Fi network can scan and pay!
        // In production (e.g. quantumshield.com), window.location.origin is used cleanly.
        let baseUrl = window.location.origin;
        if (
          (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") &&
          ipRes?.local_ip &&
          ipRes.local_ip !== "127.0.0.1"
        ) {
          const port = window.location.port ? `:${window.location.port}` : "";
          baseUrl = `${window.location.protocol}//${ipRes.local_ip}${port}`;
        }
        setPayUrl(`${baseUrl}/pay/${data.session_id}`);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error creating session");
      }
    }
    initSession();
  }, []);


  // Poll for transactions
  useEffect(() => {
    if (!session?.session_id) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/session/${session.session_id}/live`);
        if (res.ok) {
          const data: SessionState = await res.json();
          setSession(data);
          if (data.transactions.length > 0 && data.transactions.length - 1 !== lastTxnIndex) {
            setLastTxnIndex(data.transactions.length - 1);
          }
        }
      } catch {
        // silent fail on poll error
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [session?.session_id, lastTxnIndex]);

  async function handleModeChange(mode: "classical" | "hybrid" | "quantum_safe") {
    if (!session) return;
    try {
      const res = await fetch(`/api/session/${session.session_id}/mode`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      if (res.ok) {
        setSession({ ...session, mode });
      }
    } catch {
      // ignore mode update error
    }
  }

  const latestTxn: TransactionResult | undefined = session?.transactions[session.transactions.length - 1];

  const getVerdictColor = (color: string) => {
    if (color === "red") return "#ef4444";
    if (color === "orange") return "#f97316";
    return "#22c55e";
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-base)" }}>
      <Navbar />

      {/* Header */}
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "40px 24px 24px" }}>
        <div className="badge badge-cyan" style={{ marginBottom: "12px" }}>
          <Radio size={12} /> Live Interactive QR Demonstration
        </div>
        <h1 style={{ fontSize: "clamp(26px, 4vw, 40px)", marginBottom: "8px" }}>
          Live Quantum Interception Dashboard
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "15px", maxWidth: "680px" }}>
          Scan the QR code below with any phone to transmit a live payment.
          Watch the transaction get encrypted, intercepted on the wire, and attacked in real-time.
        </p>
      </div>

      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "0 24px 60px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: "24px", alignItems: "start" }}>

          {/* Left Column: QR Code & Mode Selector */}
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            
            {/* QR Card */}
            <div className="glass" style={{ padding: "28px", textAlign: "center", position: "relative" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", marginBottom: "16px" }}>
                <QrCode size={18} color="var(--cyan)" />
                <span style={{ fontWeight: 700, fontSize: "14px" }}>Scan to Pay with Phone</span>
              </div>

              {payUrl ? (
                <div style={{ background: "#fff", padding: "16px", borderRadius: "16px", display: "inline-block", boxShadow: "0 0 24px rgba(6,182,212,0.3)" }}>
                  <QRCodeCanvas value={payUrl} size={200} level="M" />
                </div>
              ) : (
                <div style={{ height: "200px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Loader2 size={32} color="var(--cyan)" style={{ animation: "spin 0.7s linear infinite" }} />
                </div>
              )}

              <p style={{ fontSize: "12px", color: "var(--cyan)", fontFamily: "monospace", marginTop: "16px", wordBreak: "break-all" }}>
                {payUrl}
              </p>
              <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "6px" }}>
                Session ID: <strong style={{ color: "#fff" }}>{session?.session_id}</strong>
              </p>
            </div>

            {/* Encryption Mode Switcher */}
            <div className="glass" style={{ padding: "24px" }}>
              <span style={{ display: "block", fontSize: "12px", color: "var(--text-muted)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "12px" }}>
                Live Protection Mode
              </span>

              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {MODES.map((m) => {
                  const active = session?.mode === m.id;
                  const Icon = m.id === "classical" ? AlertTriangle : m.id === "hybrid" ? Layers : Shield;
                  return (
                    <button
                      key={m.id}
                      onClick={() => handleModeChange(m.id)}
                      style={{
                        padding: "14px",
                        borderRadius: "12px",
                        border: `1px solid ${active ? m.color + "66" : "var(--border)"}`,
                        background: active ? `${m.color}15` : "transparent",
                        textAlign: "left",
                        cursor: "pointer",
                        transition: "all 0.2s",
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                      }}
                    >
                      <Icon size={20} color={m.color} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "13px", color: active ? m.color : "#fff" }}>
                          {m.label}
                        </div>
                        <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "2px" }}>
                          {m.desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Right Column: Live Interception Monitor */}
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            
            {/* Waiting State */}
            {!latestTxn && (
              <div className="glass" style={{ padding: "80px 32px", textAlign: "center" }}>
                <div style={{ position: "relative", width: "64px", height: "64px", margin: "0 auto 20px" }}>
                  <Radio size={64} color="var(--cyan)" style={{ animation: "pulse 2s infinite", opacity: 0.8 }} />
                </div>
                <h3 style={{ fontSize: "20px", fontWeight: 700, marginBottom: "8px" }}>Listening for Mobile Payments...</h3>
                <p style={{ fontSize: "14px", color: "var(--text-secondary)", maxWidth: "460px", margin: "0 auto" }}>
                  Scan the QR code on the left with your phone. Once you submit a payment, the live wire intercept and quantum attack will trigger instantly.
                </p>
              </div>
            )}

            {/* Live Interception Results */}
            {latestTxn && (
              <div className="glass fade-up" style={{ padding: "32px", border: `1px solid ${getVerdictColor(latestTxn.attacker.verdict_color)}44` }}>
                
                {/* Transaction Arrived Alert Banner */}
                <div style={{ padding: "14px 20px", borderRadius: "12px", background: "rgba(6,182,212,0.1)", border: "1px solid rgba(6,182,212,0.3)", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <CheckCircle size={18} color="#06b6d4" />
                    <span style={{ fontSize: "14px", fontWeight: 700 }}>
                      INCOMING TRANSACTION RECEIVED
                    </span>
                  </div>
                  <span style={{ fontSize: "12px", color: "var(--cyan)", fontWeight: 600 }}>
                    {latestTxn.encryption_algorithm}
                  </span>
                </div>

                {/* Packet Intercepted Box */}
                <div style={{ marginBottom: "24px" }}>
                  <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", display: "block", marginBottom: "8px" }}>
                    📡 Intercepted Wire Packet (Ciphertext)
                  </span>
                  <div className="hex-block" style={{ fontSize: "12px", padding: "14px" }}>
                    {latestTxn.encrypted_packet || (latestTxn.encryption_layers ? `[RSA] ${latestTxn.encryption_layers.layer_1.encrypted_packet}\n[Kyber] ${latestTxn.encryption_layers.layer_2.ciphertext}` : "")}
                  </div>
                </div>

                {/* Attacker Verdict Display */}
                <div
                  style={{
                    padding: "24px",
                    borderRadius: "16px",
                    background: `${getVerdictColor(latestTxn.attacker.verdict_color)}0d`,
                    border: `1px solid ${getVerdictColor(latestTxn.attacker.verdict_color)}44`,
                    marginBottom: "24px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                      {latestTxn.attacker.attack_success ? (
                        <Skull size={28} color="#ef4444" />
                      ) : (
                        <Shield size={28} color={getVerdictColor(latestTxn.attacker.verdict_color)} />
                      )}
                      <div>
                        <h3 style={{ fontSize: "18px", fontWeight: 800, color: getVerdictColor(latestTxn.attacker.verdict_color) }}>
                          ATTACKER VERDICT: {latestTxn.attacker.verdict}
                        </h3>
                        <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>Shor&apos;s Quantum Algorithm Execution</p>
                      </div>
                    </div>
                  </div>

                  <p style={{ fontSize: "14px", color: "var(--text-secondary)", lineHeight: "1.6", marginBottom: "16px" }}>
                    {latestTxn.attacker.message}
                  </p>

                  {/* DECRYPTED DATA EXPOSURE (THE SHOWSTOPPER) */}
                  {latestTxn.attacker.decrypted_data && (
                    <div style={{ padding: "16px", borderRadius: "12px", background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.4)" }}>
                      <p style={{ fontSize: "12px", fontWeight: 800, color: "#ef4444", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "12px", display: "flex", alignItems: "center", gap: "6px" }}>
                        <AlertTriangle size={14} /> EXPOSED EXAMINER / SENDER DATA:
                      </p>

                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", fontSize: "14px" }}>
                        <div>
                          <span style={{ color: "var(--text-muted)", fontSize: "12px" }}>Sender Name:</span>
                          <p style={{ fontWeight: 800, color: "#ef4444" }}>{latestTxn.attacker.decrypted_data.sender_name}</p>
                        </div>
                        <div>
                          <span style={{ color: "var(--text-muted)", fontSize: "12px" }}>Amount:</span>
                          <p style={{ fontWeight: 800, color: "#ef4444" }}>₹{latestTxn.attacker.decrypted_data.amount.toLocaleString()}</p>
                        </div>
                        <div>
                          <span style={{ color: "var(--text-muted)", fontSize: "12px" }}>Sender Account:</span>
                          <p style={{ fontWeight: 700, fontFamily: "monospace", color: "#ef4444" }}>{latestTxn.attacker.decrypted_data.sender_account}</p>
                        </div>
                        <div>
                          <span style={{ color: "var(--text-muted)", fontSize: "12px" }}>Timestamp:</span>
                          <p style={{ fontWeight: 600, fontSize: "12px", color: "#ef4444" }}>{latestTxn.attacker.decrypted_data.timestamp}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {!latestTxn.attacker.decrypted_data && (
                    <div style={{ padding: "16px", borderRadius: "12px", background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)", color: "#22c55e", fontWeight: 700, fontSize: "14px", textAlign: "center" }}>
                      🛡️ TRANSACTION SECURE — Data remains completely encrypted despite quantum attack attempt.
                    </div>
                  )}
                </div>

                {/* History list */}
                {session && session.transactions.length > 1 && (
                  <div>
                    <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", display: "block", marginBottom: "10px" }}>
                      Transaction History ({session.transactions.length})
                    </span>
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                      {session.transactions.map((t, idx) => (

                        <div key={idx} style={{ padding: "10px 14px", borderRadius: "8px", background: "rgba(255,255,255,0.03)", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "13px" }}>
                          <div>
                            <span style={{ fontWeight: 600, marginRight: "10px" }}>{t.transaction.sender_name}</span>
                            <span style={{ color: "var(--text-muted)" }}>₹{t.transaction.amount}</span>
                          </div>
                          <span className="badge" style={{ background: `${getVerdictColor(t.attacker.verdict_color)}20`, color: getVerdictColor(t.attacker.verdict_color) }}>
                            {t.attacker.verdict}
                          </span>
                        </div>
                      ))}
                    </div>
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
