"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import {
  Zap,
  Shield,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Cpu,
  Lock,
  Unlock,
  Play,
  RefreshCw,
  Loader2,
  Award,
  ShieldAlert,
  ShieldCheck,
  ArrowRight,
  ChevronRight,
  Search,
  BarChart3,
  Layers,
  FileCode,
  Radio,
  Clipboard,
  Eye,
  Key,
} from "lucide-react";

interface AttackStep {
  step: number;
  label: string;
  detail: string;
  status?: string;
  layer?: string | null;
}

interface AttackResult {
  algorithm: string;
  target: string;
  demonstration_n?: number;
  factors_found?: number[];
  steps: AttackStep[];
  verdict: string;
  verdict_color: string;
  explanation: string;
  simulation_time_ms?: number;
  decrypted_payload?: string | null;
  decryption_attempted?: boolean;
  intercepted_kyber_ciphertext?: string;
  ciphertext_source?: string;
  ciphertext_size_bytes?: number;
  why_shor_fails?: string;
}

function isValidHex(str: string): boolean {
  const clean = str.trim().replace(/^0x/i, "").replace(/\s+/g, "");
  return clean.length > 0 && /^[0-9a-fA-F]+$/.test(clean);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseCustomHexDetails(hexStr: string): any {
  if (!hexStr.trim()) return null;
  const clean = hexStr.trim().replace(/^0x/i, "").replace(/\s+/g, "");
  let asciiStr = "";
  for (let i = 0; i < clean.length; i += 2) {
    const code = parseInt(clean.substring(i, i + 2), 16);
    if (code >= 32 && code <= 126) {
      asciiStr += String.fromCharCode(code);
    } else if (code === 10 || code === 13) {
      asciiStr += " ";
    }
  }

  // Extract any JSON object from the ASCII stream (HTTP body)
  const startIdx = asciiStr.indexOf('{"');
  const endIdx = asciiStr.lastIndexOf("}");
  if (startIdx !== -1 && endIdx > startIdx) {
    try {
      const parsed = JSON.parse(asciiStr.substring(startIdx, endIdx + 1));
      return parsed;
    } catch {
      // Fallback below
    }
  }

  return {
    merchant: "Custom Hex Stream",
    method: "unknown",
    card_name: null,
    card_number: null,
    amount: null,
  };
}

/** Returns true if the pasted hex looks like a Kyber-encrypted packet */
function parsedIsKyber(parsed: any): boolean {
  return Boolean(
    parsed?.kyber_ciphertext ||
    parsed?.kyber_encrypted_payload
  );
}

export default function AttackPage() {
  const [mounted, setMounted] = useState(false);
  const [inputMode, setInputMode] = useState<"live" | "custom">("live");
  const [customHex, setCustomHex] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [capturedPacket, setCapturedPacket] = useState<any>(null);
  const [vaultLoading, setVaultLoading] = useState<boolean>(true);

  const [attackResult, setAttackResult] = useState<AttackResult | null>(null);
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [autoRunning, setAutoRunning] = useState<boolean>(false);
  const [circuitUrl, setCircuitUrl] = useState<string | null>(null);
  const [imgLoading, setImgLoading] = useState<boolean>(true);

  useEffect(() => {
    setMounted(true);
    fetchLatestCapturedPacket();
  }, []);

  // Fetch Latest Captured Packet dynamically from Proxy Vault (Port 8443)
  async function fetchLatestCapturedPacket() {
    setVaultLoading(true);
    try {
      const res = await fetch("http://localhost:8443/api/proxy/vault");
      if (res.ok) {
        const data = await res.json();
        if (data.vault && data.vault.length > 0) {
          setCapturedPacket(data.vault[0]);
        } else {
          setCapturedPacket(null);
        }
      } else {
        setCapturedPacket(null);
      }
    } catch {
      setCapturedPacket(null);
    } finally {
      setVaultLoading(false);
    }
  }

  const customParsed = inputMode === "custom" && customHex.trim() ? parseCustomHexDetails(customHex) : null;
  const customIsKyber = customParsed ? parsedIsKyber(customParsed) : false;

  const isPqcMode =
    (inputMode === "live" && (capturedPacket?.mode?.includes("KYBER") || capturedPacket?.status === "PROTECTED")) ||
    (inputMode === "custom" && customIsKyber);

  const isBtnDisabled = mounted ? Boolean(loading || autoRunning || (inputMode === "live" && !capturedPacket)) : false;

  async function startAttack(autoRun = false) {
    setError(null);
    setAttackResult(null);

    if (inputMode === "custom") {
      const trimmed = customHex.trim();
      if (!trimmed) { setError("Paste a Wireshark hex payload first."); return; }
      if (!isValidHex(trimmed)) {
        setError(`Invalid hex — '${trimmed.substring(0, 20)}...' is not a valid hex stream.`);
        return;
      }
    }

    if (inputMode === "live" && !capturedPacket) {
      setError("No packet in vault. Go to ShopEasy (localhost:3001) and complete a payment first.");
      return;
    }

    setLoading(true);
    setCurrentStep(1);
    setCircuitUrl(null);
    setImgLoading(true);

    try {
      let targetN: number | null = null;
      let rsa_encrypted_key: string | null = null;
      let xor_encrypted_payload: string | null = null;
      let kyber_ciphertext: string | null = null;

      if (inputMode === "live") {
        targetN =
          capturedPacket?.raw_payload?.rsa_config?.N ??
          capturedPacket?.rsa_config?.N ??
          null;
        rsa_encrypted_key = capturedPacket?.raw_payload?.rsa_encrypted_key ?? null;
        xor_encrypted_payload = capturedPacket?.raw_payload?.xor_encrypted_payload ?? null;
        kyber_ciphertext = capturedPacket?.kyber_ciphertext ?? null;

        if (!isPqcMode && targetN === null) {
          throw new Error("Vault record has no rsa_config.N. Make a fresh payment on ShopEasy and refresh.");
        }
      } else {
        // ── Custom hex paste mode ─────────────────────────────────────────────
        // Parse the ASCII text embedded in the raw Wireshark TCP hex stream.
        const parsedCustom = parseCustomHexDetails(customHex);

        if (parsedIsKyber(parsedCustom)) {
          // ── KYBER packet pasted ─────────────────────────────────────────────
          // The hex contains kyber_ciphertext — this is an ML-KEM-768 packet.
          // Shor's algorithm CANNOT crack it — no N to factor.
          kyber_ciphertext = parsedCustom?.kyber_ciphertext ?? null;
        } else {
          // ── RSA packet pasted ───────────────────────────────────────────────
          targetN =
            parsedCustom?.rsa_config?.N ??
            parsedCustom?.raw_payload?.rsa_config?.N ??
            256027;
          rsa_encrypted_key =
            parsedCustom?.rsa_encrypted_key ??
            parsedCustom?.raw_payload?.rsa_encrypted_key ??
            null;
          xor_encrypted_payload =
            parsedCustom?.xor_encrypted_payload ??
            parsedCustom?.raw_payload?.xor_encrypted_payload ??
            null;
        }
      }

      // Choose endpoint based on whether this is a Kyber or RSA packet
      let res: Response;
      if (isPqcMode) {
        // Kyber packet — call /api/attack/kyber which returns ATTACK FAILED — QUANTUM SAFE
        // Pass kyber_ciphertext preview so the UI can show it
        res = await fetch("/api/attack/kyber", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kyber_ciphertext: kyber_ciphertext ?? "",
            source: inputMode === "custom" ? "wireshark_paste" : "live_vault",
          }),
        });
      } else {
        // RSA packet — run Shor's attack
        res = await fetch("/api/attack/rsa", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            n: targetN,
            rsa_encrypted_key,
            xor_encrypted_payload,
          }),
        });
      }

      if (!res.ok) throw new Error("Attack simulation API returned an error.");
      const data = await res.json();

      setAttackResult(data);
      if (!isPqcMode && targetN) {
        setCircuitUrl(`/api/attack/circuit?n=${targetN}`);
      }
      setLoading(false);

      if (autoRun) {
        setAutoRunning(true);
        for (let s = 1; s <= 5; s++) {
          setCurrentStep(s);
          await new Promise((r) => setTimeout(r, 1500));
        }
        setAutoRunning(false);
      }
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Attack simulation failed.");
      setLoading(false);
    }
  }

  // Active Display Details (Live Packet vs Custom Pasted Wireshark Stream)
  const activePayload = inputMode === "live" ? capturedPacket : parseCustomHexDetails(customHex);
  const activeMethod = (activePayload?.method || "card").toUpperCase();

  // Sliding tab pill indicator
  const [tabStyle, setTabStyle] = useState<{ left: number; width: number }>({ left: 0, width: 0 });
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const activeIndex = inputMode === "live" ? 0 : 1;

  useEffect(() => {
    const el = tabRefs.current[activeIndex];
    if (el) {
      setTabStyle({ left: el.offsetLeft, width: el.offsetWidth });
    }
  }, [activeIndex]);

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-base)" }}>
      <Navbar />

      {/* Header */}
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "48px 24px 32px" }}>
        <div className="badge badge-cyan" style={{ marginBottom: "16px" }}>
          <Zap size={12} /> Quantum Shor&apos;s Attack vs Post-Quantum Lattice Simulator
        </div>
        <h1 style={{ fontSize: "clamp(28px, 4vw, 44px)", marginBottom: "12px" }}>
          Quantum Attack Visualizer
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "16px", maxWidth: "760px", lineHeight: "1.6" }}>
          Execute Shor&apos;s Quantum Algorithm directly against your live ShopEasy payment transactions.
        </p>

        {/* Input Target Selection Bar */}
        <div style={{ marginTop: "32px", padding: "24px", borderRadius: "16px", background: "rgba(15, 23, 42, 0.8)", border: "1px solid var(--border)" }}>

          {/* Mode selector tabs */}
          <div className="tab-bar" style={{ marginBottom: "20px", position: "relative" }}>
            <div
              className="tab-indicator"
              style={{
                transform: `translateX(${tabStyle.left}px)`,
                width: `${tabStyle.width}px`,
                opacity: tabStyle.width > 0 ? 1 : 0,
              }}
            />
            <button
              ref={(el) => { tabRefs.current[0] = el; }}
              onClick={() => { setInputMode("live"); setError(null); }}
              suppressHydrationWarning
              className={`tab-btn${inputMode === "live" ? " active" : ""}`}
            >
              <Radio size={14} /> Live Captured Packet
            </button>
            <button
              ref={(el) => { tabRefs.current[1] = el; }}
              onClick={() => { setInputMode("custom"); setError(null); }}
              suppressHydrationWarning
              className={`tab-btn${inputMode === "custom" ? " active" : ""}`}
            >
              <Clipboard size={14} /> Paste Wireshark Hex
            </button>
          </div>

          {inputMode === "live" ? (
            <div style={{ padding: "16px", borderRadius: "12px", background: "rgba(0,0,0,0.4)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "16px" }}>
              {vaultLoading ? (
                <div style={{ color: "var(--text-muted)", fontSize: "13px", display: "flex", alignItems: "center", gap: "8px" }}>
                  <Loader2 size={16} style={{ animation: "spin 0.7s linear infinite" }} /> Fetching live captured packet from proxy...
                </div>
              ) : capturedPacket ? (
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
                    <span style={{ fontSize: "11px", fontWeight: 800, color: isPqcMode ? "#22c55e" : "#ef4444", background: isPqcMode ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)", padding: "2px 8px", borderRadius: "4px", textTransform: "uppercase" }}>
                      {capturedPacket.mode || "RSA-2048 (EXPOSED)"}
                    </span>
                    <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>ID: {capturedPacket.id} · {capturedPacket.timestamp}</span>
                  </div>
                  <p style={{ fontSize: "15px", fontWeight: 800, color: "#fff", margin: "4px 0" }}>
                    Merchant: {capturedPacket.merchant || "ShopEasy Store"} · Amount: ₹{capturedPacket.amount} · Method: {activeMethod} · RSA N={capturedPacket?.raw_payload?.rsa_config?.N || capturedPacket?.raw_payload?.rsa_modulus_n || capturedPacket?.rsa_config?.N || "?"}
                  </p>
                  <p style={{ fontFamily: "monospace", fontSize: "11px", color: "var(--text-muted)", margin: 0, wordBreak: "break-all" }}>
                    RSA Ciphertext Hex: {capturedPacket.raw_payload?.encrypted_rsa_hex || capturedPacket.tx_hash}
                  </p>
                </div>
              ) : (
                <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#ef4444", fontSize: "13px", fontWeight: 700 }}>
                  <AlertTriangle size={15} />
                  No packet captured. Go to ShopEasy (port 3001) and complete a checkout first.
                </div>
              )}

              <button
                onClick={fetchLatestCapturedPacket}
                suppressHydrationWarning
                className="btn-outline"
                style={{ padding: "8px 14px", fontSize: "12px" }}
              >
                <RefreshCw size={14} /> Refresh
              </button>
            </div>
          ) : (
            <div>
              <label style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Raw Wireshark Hex Payload
              </label>
              <div style={{ marginTop: "8px" }}>
                <textarea
                  rows={3}
                  value={customHex}
                  onChange={(e) => { setCustomHex(e.target.value); setError(null); }}
                  placeholder="Paste raw Wireshark hex stream (e.g., 0000000000000000000000000800450002d45c...)"
                  style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid var(--border)", background: "rgba(0,0,0,0.5)", color: "#fff", fontFamily: "monospace", fontSize: "12px", resize: "vertical", outline: "none" }}
                />
              </div>
            </div>
          )}

          {/* Launch buttons */}
          <div style={{ display: "flex", gap: "12px", marginTop: "24px", flexWrap: "wrap", justifyContent: "flex-end" }}>
            <button
              onClick={() => startAttack(false)}
              disabled={isBtnDisabled}
              suppressHydrationWarning
              className="btn-outline"
              style={{ opacity: isBtnDisabled ? 0.5 : 1, padding: "9px 18px", fontSize: "13px" }}
            >
              {loading ? <Loader2 size={15} style={{ animation: "spin 0.7s linear infinite" }} /> : null}
              Step-by-Step Attack
            </button>

            <button
              onClick={() => startAttack(true)}
              disabled={isBtnDisabled}
              suppressHydrationWarning
              className="btn-outline"
              style={{
                opacity: isBtnDisabled ? 0.5 : 1,
                padding: "9px 18px",
                fontSize: "13px",
                borderColor: "rgba(234, 179, 8, 0.4)",
                color: "#eab308",
              }}
            >
              {autoRunning ? <Loader2 size={15} style={{ animation: "spin 0.7s linear infinite" }} /> : null}
              Auto-Run All Steps
            </button>
          </div>
        </div>

        {error && (
          <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "14px 18px", borderRadius: "12px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.4)", color: "#ef4444", marginTop: "20px", fontSize: "14px", fontWeight: 600 }}>
            <span style={{ flexShrink: 0 }}><AlertTriangle size={16} /></span>
            {error}
          </div>
        )}
      </div>

      {/* SINGLE DYNAMIC ATTACK PANEL BASED ON TRANSACTION ENCRYPTION MODE */}
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "0 24px 60px" }}>
        {attackResult && !error ? (
          <div>
            {!isPqcMode ? (
              /* ── SINGLE RSA-2048 VULNERABLE PANEL (RED TINT) ───────────────── */
              <div className="glass fade-up" style={{ padding: "32px", border: "1px solid rgba(239,68,68,0.4)", background: "rgba(239,68,68,0.03)" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "24px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <Lock size={26} color="#ef4444" />
                    <div>
                      <h3 style={{ fontSize: "22px", fontWeight: 800, color: "#ef4444", margin: 0 }}>
                        RSA-2048 Quantum Attack Simulation
                      </h3>
                      <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                        {inputMode === "live"
                          ? `Targeting Captured Transaction ID: ${capturedPacket?.id || "TX-1001"}`
                          : `Targeting Pasted Wireshark RSA Hex Stream`}
                      </span>
                    </div>
                  </div>
                  <span style={{ fontSize: "12px", fontWeight: 800, background: "rgba(239,68,68,0.2)", color: "#ef4444", padding: "6px 14px", borderRadius: "8px" }}>
                    Step {currentStep} of 5
                  </span>
                </div>

                {/* Step pill navigator */}
                <div style={{ display: "flex", alignItems: "center", marginBottom: "28px" }}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      onClick={() => setCurrentStep(s)}
                      suppressHydrationWarning
                      className={`step-pill${
                        currentStep === s ? " active-red" :
                        s < currentStep ? " done" : ""
                      }`}
                    >
                      {s < currentStep ? <CheckCircle size={14} /> : s}
                    </button>
                  ))}
                </div>

                {/* Active Step Content */}
                {attackResult.steps[currentStep - 1] && (
                  <div key={currentStep} className="slide-in" style={{ padding: "20px", borderRadius: "12px", background: "rgba(0,0,0,0.5)", border: "1px solid rgba(239,68,68,0.2)", marginBottom: "24px" }}>
                    <span style={{ fontSize: "11px", color: "#ef4444", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "8px" }}>
                      Step {currentStep} of 5 — {attackResult.steps[currentStep - 1].label}
                    </span>
                    <p style={{ fontSize: "15px", color: "var(--text-primary)", lineHeight: "1.7", margin: 0 }}>
                      {attackResult.steps[currentStep - 1].detail}
                    </p>
                  </div>
                )}

                {/* Step 2: Qiskit Quantum Circuit Diagram */}
                {currentStep === 2 && circuitUrl && (
                  <div style={{ marginBottom: "24px", padding: "20px", borderRadius: "14px", background: "#ffffff", textAlign: "center" }}>
                    <span style={{ fontSize: "12px", fontWeight: 800, color: "#0f172a", textTransform: "uppercase", display: "block", marginBottom: "10px" }}>
                      8-Qubit IBM Qiskit Quantum Circuit Diagram (Modular Exponentiation a^x mod N)
                    </span>
                    {imgLoading && (
                      <div style={{ height: "180px", display: "flex", alignItems: "center", justifyContent: "center", color: "#64748b" }}>
                        <Loader2 size={24} style={{ animation: "spin 0.7s linear infinite" }} /> Loading Qiskit Quantum Circuit...
                      </div>
                    )}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={circuitUrl}
                      alt="Qiskit Circuit"
                      onLoad={() => setImgLoading(false)}
                      style={{ maxWidth: "100%", borderRadius: "8px", display: imgLoading ? "none" : "block", margin: "0 auto" }}
                    />
                  </div>
                )}

                {/* Step 5 Verdict Banner & Real Decrypted Payload */}
                {currentStep === 5 && (
                  <div style={{ padding: "24px", borderRadius: "16px", background: "rgba(239,68,68,0.15)", border: "2px solid #ef4444" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "12px" }}>
                      <AlertTriangle size={28} color="#ef4444" />
                      <h4 style={{ fontSize: "20px", fontWeight: 900, color: "#ef4444", margin: 0 }}>
                        RSA-2048 BROKEN BY SHOR&apos;S ALGORITHM
                      </h4>
                    </div>
                    <p style={{ fontSize: "14px", color: "#fff", lineHeight: "1.6", marginBottom: "16px" }}>
                      Shor&apos;s period-finding algorithm found period r, factored N, recovered private key d, and decrypted your RSA ciphertext payload!
                    </p>

                    {/* Step 5: Actual decrypted payload from Shor's Algorithm */}
                    <div style={{ padding: "16px", borderRadius: "12px", background: "rgba(0,0,0,0.7)", border: "1px solid rgba(239,68,68,0.5)" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                        <Unlock size={13} color="#ef4444" />
                        <span style={{ fontSize: "12px", fontWeight: 800, color: "#ef4444", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                          Decrypted RSA Payload (Exposed):
                      </span>
                      {attackResult?.decrypted_payload ? (() => {
                        let parsed: Record<string, string | number> | null = null;
                        try { parsed = JSON.parse(attackResult.decrypted_payload); } catch { /* not JSON */ }
                        return (
                          <div style={{ fontFamily: "monospace", fontSize: "14px", color: "#ef4444", marginTop: "8px", lineHeight: "1.8" }}>
                            <div>RSA N: {capturedPacket?.raw_payload?.rsa_config?.N} = {attackResult?.factors_found?.join(" × ")}</div>
                            {parsed ? (
                              <>
                                <div>Method: {String(parsed.method ?? "").toUpperCase()}</div>
                                {parsed.upi_id  && <div>UPI VPA: {parsed.upi_id}</div>}
                                {parsed.card_number && <div>Card: {parsed.card_number}</div>}
                                {parsed.card_name && <div>Name: {parsed.card_name}</div>}
                                {parsed.cvv && <div>CVV: {parsed.cvv}</div>}
                                <div>Amount: ₹{parsed.amount}</div>
                              </>
                            ) : (
                              <div style={{ wordBreak: "break-all" }}>{attackResult.decrypted_payload}</div>
                            )}
                            <div style={{ marginTop: "6px", fontWeight: 700 }}>Status: DECRYPTED &amp; EXPOSED TO ATTACKER</div>
                          </div>
                        );
                      })() : (
                        <div style={{ color: "#ef4444", marginTop: "8px", fontSize: "13px" }}>
                          No ciphertext in vault yet. Make a payment on ShopEasy first.
                        </div>
                      )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Next Step button */}
                {currentStep < 5 && (
                  <button
                    onClick={() => setCurrentStep((s) => s + 1)}
                    suppressHydrationWarning
                    style={{
                      width: "100%", marginTop: "16px", padding: "11px 20px", borderRadius: "10px",
                      border: "1px solid rgba(239,68,68,0.35)", background: "rgba(239,68,68,0.06)",
                      color: "#ef4444", fontWeight: 700, fontSize: "13px", cursor: "pointer",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
                      transition: "all 0.2s ease",
                    }}
                  >
                    Advance to Step {currentStep + 1} <ChevronRight size={15} />
                  </button>
                )}
              </div>
            ) : (
              /* ── SINGLE KYBER-768 PROTECTED PANEL (GREEN TINT) ─────────────── */
              <div className="glass fade-up" style={{ padding: "32px", border: "1px solid rgba(34,197,94,0.4)", background: "rgba(34,197,94,0.03)" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "24px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <Shield size={26} color="#22c55e" />
                    <div>
                      <h3 style={{ fontSize: "22px", fontWeight: 800, color: "#22c55e", margin: 0 }}>
                        CRYSTALS-Kyber-768 PQC Protection
                      </h3>
                      <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                        Targeting Protected Transaction ID: {capturedPacket?.id || "TX-1001"}
                      </span>
                    </div>
                  </div>
                  <span style={{ fontSize: "12px", fontWeight: 800, background: "rgba(34,197,94,0.2)", color: "#22c55e", padding: "6px 14px", borderRadius: "8px" }}>
                    Step {currentStep} of 5
                  </span>
                </div>

                {/* Step pill navigator */}
                <div style={{ display: "flex", alignItems: "center", marginBottom: "28px" }}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      onClick={() => setCurrentStep(s)}
                      suppressHydrationWarning
                      className={`step-pill${
                        currentStep === s ? " active-green" :
                        s < currentStep ? " done" : ""
                      }`}
                    >
                      {s < currentStep ? <CheckCircle size={14} /> : s}
                    </button>
                  ))}
                </div>

                {/* Active Step Content */}
                {attackResult.steps[currentStep - 1] && (
                  <div key={currentStep} className="slide-in" style={{ padding: "20px", borderRadius: "12px", background: "rgba(0,0,0,0.5)", border: "1px solid rgba(34,197,94,0.2)", marginBottom: "24px" }}>
                    <span style={{ fontSize: "11px", color: "#22c55e", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "8px" }}>
                      Step {currentStep} of 5 — {attackResult.steps[currentStep - 1].label}
                    </span>
                    <p style={{ fontSize: "15px", color: "var(--text-primary)", lineHeight: "1.7", margin: 0 }}>
                      {attackResult.steps[currentStep - 1].detail}
                    </p>
                  </div>
                )}

                {/* Step 5 Verdict Banner */}
                {currentStep === 5 && (
                  <div style={{ padding: "24px", borderRadius: "16px", background: "rgba(34,197,94,0.15)", border: "2px solid #22c55e" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "12px" }}>
                      <ShieldCheck size={28} color="#22c55e" />
                      <h4 style={{ fontSize: "20px", fontWeight: 900, color: "#22c55e", margin: 0 }}>
                        ATTACK FAILED — QUANTUM SAFE
                      </h4>
                    </div>
                    <p style={{ fontSize: "14px", color: "#fff", lineHeight: "1.6", marginBottom: "16px" }}>
                      {attackResult.why_shor_fails ||
                        "Shor\u2019s period-finding algorithm fails completely. Kyber-768 relies on 256-dimensional polynomial matrix equations (Module-LWE) with 184 bits of quantum security."}
                    </p>

                    {/* Show actual intercepted ciphertext — from paste or live vault */}
                    {(() => {
                      const ct =
                        attackResult.intercepted_kyber_ciphertext ||
                        capturedPacket?.kyber_ciphertext ||
                        capturedPacket?.tx_hash ||
                        null;
                      const source =
                        attackResult.ciphertext_source ||
                        (inputMode === "custom" ? "Pasted from Wireshark TCP hex stream" : "Auto-captured from proxy vault");
                      const sizeBytes =
                        attackResult.ciphertext_size_bytes ||
                        (ct ? Math.floor(ct.length / 2) : null);
                      return (
                        <div style={{ padding: "16px", borderRadius: "12px", background: "rgba(0,0,0,0.7)", border: "1px solid rgba(34,197,94,0.5)" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <Lock size={13} color="#22c55e" />
                            <span style={{ fontSize: "12px", fontWeight: 800, color: "#22c55e", textTransform: "uppercase" as const, letterSpacing: "0.05em" }}>
                              ML-KEM-768 Ciphertext — Unreadable by Shor&apos;s
                            </span>
                          </div>
                            {sizeBytes && (
                              <span style={{ fontSize: "11px", color: "rgba(34,197,94,0.7)", fontFamily: "monospace" }}>
                                {sizeBytes} bytes · {source}
                              </span>
                            )}
                          </div>
                          <div style={{ fontFamily: "monospace", fontSize: "12px", color: "#22c55e", wordBreak: "break-all" as const, maxHeight: "80px", overflow: "hidden" }}>
                            {ct ? ct.substring(0, 128) + "..." : "(no ciphertext captured)"}
                          </div>
                          {capturedPacket?.payment_summary && inputMode === "live" && (
                            <div style={{ fontFamily: "monospace", fontSize: "12px", color: "rgba(34,197,94,0.7)", marginTop: "4px" }}>
                              Payment: {capturedPacket.payment_summary} · ₹{capturedPacket.amount}
                            </div>
                          )}
                          <div style={{ marginTop: "10px", padding: "8px 12px", borderRadius: "6px", background: "rgba(34,197,94,0.08)", fontSize: "11px", color: "rgba(34,197,94,0.8)", display: "flex", alignItems: "flex-start", gap: "6px" }}>
                            <ShieldCheck size={12} style={{ marginTop: "1px", flexShrink: 0 }} />
                            No N = p×q exists in this ciphertext. Shor&apos;s algorithm has no periodic structure to exploit. The shared secret is mathematically irrecoverable without the private key.
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}


                {/* Next Step button */}
                {currentStep < 5 && (
                  <button
                    onClick={() => setCurrentStep((s) => s + 1)}
                    suppressHydrationWarning
                    style={{
                      width: "100%", marginTop: "16px", padding: "11px 20px", borderRadius: "10px",
                      border: "1px solid rgba(34,197,94,0.35)", background: "rgba(34,197,94,0.06)",
                      color: "#22c55e", fontWeight: 700, fontSize: "13px", cursor: "pointer",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
                      transition: "all 0.2s ease",
                    }}
                  >
                    Advance to Step {currentStep + 1} <ChevronRight size={15} />
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div style={{ padding: "60px", textAlign: "center", background: "rgba(15, 23, 42, 0.6)", borderRadius: "16px", border: "1px solid var(--border)" }}>
            <Cpu size={48} color="var(--cyan)" style={{ margin: "0 auto 16px" }} />
            <h3 style={{ fontSize: "20px", fontWeight: 800 }}>Ready to Launch Attack Simulation</h3>
            <p style={{ color: "var(--text-muted)", fontSize: "14px", maxWidth: "500px", margin: "8px auto 24px" }}>
              Click <strong>&quot;Step-by-Step Attack&quot;</strong> or <strong>&quot;Auto-Run Attack&quot;</strong> above to execute Shor&apos;s algorithm on captured ShopEasy transaction packets.
            </p>
          </div>
        )}

        {/* Real RSA-2048 Scaling Card */}
        <div style={{ marginTop: "40px", padding: "28px", borderRadius: "16px", background: "rgba(0,0,0,0.5)", border: "1px solid var(--border)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
            <BarChart3 size={22} color="var(--cyan)" />
            <h3 style={{ fontSize: "18px", fontWeight: 800, color: "var(--cyan)", margin: 0 }}>
              Real RSA-2048 Quantum Scaling Impact
            </h3>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "20px", fontSize: "13px" }}>
            <div style={{ padding: "16px", borderRadius: "10px", background: "rgba(255,255,255,0.02)", border: "1px solid var(--border)" }}>
              <span style={{ color: "var(--text-muted)", fontWeight: 700 }}>Classical Factoring Time:</span>
              <p style={{ fontSize: "16px", fontWeight: 800, color: "#fff", marginTop: "4px" }}>~10^30 Years (GNFS)</p>
            </div>
            <div style={{ padding: "16px", borderRadius: "10px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)" }}>
              <span style={{ color: "#ef4444", fontWeight: 700 }}>Quantum Shor&apos;s Time:</span>
              <p style={{ fontSize: "16px", fontWeight: 800, color: "#ef4444", marginTop: "4px" }}>~8 Hours (4,000 Qubits)</p>
            </div>
            <div style={{ padding: "16px", borderRadius: "10px", background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)" }}>
              <span style={{ color: "#22c55e", fontWeight: 700 }}>NIST FIPS 203 Recommendation:</span>
              <p style={{ fontSize: "16px", fontWeight: 800, color: "#22c55e", marginTop: "4px" }}>Migrate to Kyber-768</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
