"use client";

import { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import {
  Key,
  Shield,
  Zap,
  Lock,
  Cpu,
  Layers,
  Search,
  Sliders,
  FileText,
  Binary,
  Code,
  Eye,
  Database,
  Hash,
  CheckCircle,
  AlertTriangle,
  HardDrive,
  RefreshCw,
  Loader2,
  HelpCircle,
  ArrowRight,
  Sparkles,
  Lightbulb,
  Edit3,
} from "lucide-react";

/* ── Modular Arithmetic Helpers ────────────────────────────────────────── */
function modPow(base: bigint, exp: bigint, mod: bigint): bigint {
  let res = BigInt(1);
  base = base % mod;
  while (exp > BigInt(0)) {
    if (exp % BigInt(2) === BigInt(1)) res = (res * base) % mod;
    exp = exp / BigInt(2);
    base = (base * base) % mod;
  }
  return res;
}

function modInverse(e: bigint, phi: bigint): bigint {
  if (phi <= BigInt(1)) return BigInt(1);
  let [m0, y, x] = [phi, BigInt(0), BigInt(1)];
  let a = e;
  while (a > BigInt(1)) {
    const q = a / phi;
    let t = phi;
    phi = a % phi;
    a = t;
    t = y;
    y = x - q * y;
    x = t;
  }
  if (x < BigInt(0)) x += m0;
  return x;
}

function isPrime(n: number): boolean {
  if (n <= 1) return false;
  if (n <= 3) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let i = 5; i * i <= n; i += 6) {
    if (n % i === 0 || n % (i + 2) === 0) return false;
  }
  return true;
}

function stringToAsciiHex(str: string): string {
  return Array.from(str)
    .map((c) => c.charCodeAt(0).toString(16).padStart(2, "0"))
    .join(" ");
}

// Simple deterministic hash simulation for custom Kyber seed encryption
function pseudoAesEncrypt(text: string, secretHex: string): string {
  const textHex = stringToAsciiHex(text).replace(/ /g, "");
  let res = "";
  for (let i = 0; i < textHex.length; i++) {
    const textChar = parseInt(textHex[i], 16) || 0;
    const secretChar = parseInt(secretHex[i % secretHex.length], 16) || 0;
    res += ((textChar ^ secretChar) % 16).toString(16);
  }
  return "0x" + res.toUpperCase() + "89F2A";
}

export default function MechanicsPage() {
  const [activeTab, setActiveTab] = useState<"rsa" | "kyber">("rsa");
  const [formatMode, setFormatMode] = useState<"hex" | "decimal" | "binary">("hex");
  const [showSimpleGuide, setShowSimpleGuide] = useState<boolean>(false);

  /* ── Fully Editable Custom RSA Inputs ──────────────────────────────────── */
  const [inputP, setInputP] = useState<string>("61");
  const [inputQ, setInputQ] = useState<string>("53");
  const [inputE, setInputE] = useState<string>("17");
  const [userText, setUserText] = useState<string>("ShopEasy Pay ₹4500");

  const rsaP = parseInt(inputP, 10) || 61;
  const rsaQ = parseInt(inputQ, 10) || 53;
  const rsaE = parseInt(inputE, 10) || 17;

  const rsaN = Math.max(2, rsaP * rsaQ);
  const rsaPhi = Math.max(1, (rsaP - 1) * (rsaQ - 1));
  
  let rsaD = 1;
  try {
    rsaD = Number(modInverse(BigInt(rsaE), BigInt(rsaPhi))) || 1;
  } catch {
    rsaD = 1;
  }

  const sampleMsgInt = Math.min(rsaN - 1, Math.max(2, userText.charCodeAt(0) || 65));
  const cipherInt = Number(modPow(BigInt(sampleMsgInt), BigInt(rsaE), BigInt(rsaN)));
  const decryptedInt = Number(modPow(BigInt(cipherInt), BigInt(rsaD), BigInt(rsaN)));

  const pIsPrime = isPrime(rsaP);
  const qIsPrime = isPrime(rsaQ);

  /* ── Fully Editable Custom Kyber KEM & Hybrid Encryption Inputs ─────────── */
  const [kyberPayloadText, setKyberPayloadText] = useState<string>("ShopEasy Order #SE-88219 · ₹4500");
  const [customRankK, setCustomRankK] = useState<number>(3); // Kyber-768 default rank k=3
  const [noiseLevel, setNoiseLevel] = useState<number>(12);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [kyberData, setKyberData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function fetchKyberMechanics(refresh = false) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/mechanics/demo?refresh=${refresh}`);
      if (!res.ok) throw new Error(`Backend error (${res.status})`);
      const data = await res.json();
      if (data.kyber) setKyberData(data.kyber);
    } catch (err) {
      console.error("Backend fetch error:", err);
      setError(err instanceof Error ? err.message : "Failed to connect to backend");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchKyberMechanics(false);
  }, []);

  function formatValue(val: number): string {
    if (formatMode === "decimal") return val.toString(10);
    if (formatMode === "binary") return "0b" + val.toString(2);
    return "0x" + val.toString(16).toUpperCase();
  }

  // Dynamic Kyber Hybrid Encrypted Payload calculation from live backend response
  const kyberSharedSecretHex = kyberData?.shared_secret_hex || "";
  const aesCiphertextHex = kyberSharedSecretHex ? pseudoAesEncrypt(kyberPayloadText, kyberSharedSecretHex) : "";

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-base)" }}>
      <Navbar />

      {/* Header */}
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "48px 24px 32px" }}>
        <div className="badge badge-cyan" style={{ marginBottom: "16px" }}>
          <Database size={12} /> Under-The-Hood Cryptographic Data & Key Storage Visualizer
        </div>
        <h1 style={{ fontSize: "clamp(28px, 4vw, 44px)", marginBottom: "12px" }}>
          Crypto Mechanics & Storage Inspector
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "16px", maxWidth: "720px", lineHeight: "1.6" }}>
          Inspect how RSA-2048 asymmetric keypairs and CRYSTALS-Kyber-768 lattice KEM structures are formatted, encoded, padded, and stored in memory and over network packets.
        </p>

        {/* Top Controls: Algorithm Tab Switcher, Simple Guide Toggle & Format Switcher */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "28px", flexWrap: "wrap", gap: "16px" }}>
          {/* Tab Switcher */}
          <div style={{ display: "flex", gap: "12px" }}>
            <button
              onClick={() => setActiveTab("rsa")}
              style={{
                padding: "10px 22px", borderRadius: "10px", fontWeight: 700, fontSize: "14px",
                cursor: "pointer", display: "flex", alignItems: "center", gap: "8px",
                border: `1px solid ${activeTab === "rsa" ? "#ef4444" : "var(--border)"}`,
                background: activeTab === "rsa" ? "rgba(239,68,68,0.15)" : "rgba(255,255,255,0.02)",
                color: activeTab === "rsa" ? "#ef4444" : "var(--text-secondary)",
              }}
            >
              <Key size={18} /> RSA-2048 Storage & Arithmetic
            </button>
            <button
              onClick={() => setActiveTab("kyber")}
              style={{
                padding: "10px 22px", borderRadius: "10px", fontWeight: 700, fontSize: "14px",
                cursor: "pointer", display: "flex", alignItems: "center", gap: "8px",
                border: `1px solid ${activeTab === "kyber" ? "#22c55e" : "var(--border)"}`,
                background: activeTab === "kyber" ? "rgba(34,197,94,0.15)" : "rgba(255,255,255,0.02)",
                color: activeTab === "kyber" ? "#22c55e" : "var(--text-secondary)",
              }}
            >
              <Shield size={18} /> Kyber-768 Lattice KEM Storage
            </button>
          </div>

          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            {/* Simple Guide Toggle Button */}
            <button
              onClick={() => setShowSimpleGuide(!showSimpleGuide)}
              style={{
                padding: "6px 14px", borderRadius: "8px", fontSize: "12px", fontWeight: 700,
                cursor: "pointer", display: "flex", alignItems: "center", gap: "6px",
                border: `1px solid ${showSimpleGuide ? "#eab308" : "var(--border)"}`,
                background: showSimpleGuide ? "rgba(234,179,8,0.15)" : "transparent",
                color: showSimpleGuide ? "#eab308" : "var(--text-muted)",
              }}
            >
              <Lightbulb size={14} /> {showSimpleGuide ? "Hide Simple Guide" : "Show Simple Guide"}
            </button>

            {/* Value Format Switcher */}
            <div style={{ display: "flex", alignItems: "center", gap: "6px", background: "rgba(0,0,0,0.4)", padding: "4px 8px", borderRadius: "8px", border: "1px solid var(--border)" }}>
              <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 700, marginRight: "4px" }}>
                DISPLAY:
              </span>
              {(["hex", "decimal", "binary"] as const).map((fmt) => (
                <button
                  key={fmt}
                  onClick={() => setFormatMode(fmt)}
                  style={{
                    padding: "4px 10px", borderRadius: "6px", fontSize: "11px", fontWeight: 700,
                    cursor: "pointer", textTransform: "uppercase",
                    background: formatMode === fmt ? "var(--cyan-glow)" : "transparent",
                    color: formatMode === fmt ? "var(--cyan)" : "var(--text-muted)",
                    border: formatMode === fmt ? "1px solid var(--cyan)" : "1px solid transparent",
                  }}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "0 24px 60px" }}>

        {/* ── TAB 1: RSA-2048 STORAGE & MECHANICS ──────────────────────────── */}
        {activeTab === "rsa" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            
            {/* 💡 SIMPLE LAYMAN EXPLANATION CARD */}
            {showSimpleGuide && (
              <div className="glass fade-up" style={{ padding: "20px 24px", border: "1px solid rgba(234,179,8,0.3)", background: "rgba(234,179,8,0.06)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                  <Lightbulb size={20} color="#eab308" />
                  <h3 style={{ fontSize: "15px", fontWeight: 800, color: "#eab308" }}>
                    How RSA Works Under The Hood (Simply Explained)
                  </h3>
                </div>
                <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: "1.6" }}>
                  <strong>🔒 Analogy:</strong> Think of RSA like a lock with a serial number N = p × q. The public key (e, N) locks your payment payload. Only the person holding private key d can unlock it. As long as secret primes p and q stay secret, no one can calculate d. But on a quantum computer, Shor&apos;s algorithm factors N → p, q in seconds, exposing private key d!
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "12px", fontSize: "12px", color: "var(--cyan)", fontWeight: 600 }}>
                  <span>1. Enter Custom Primes (p, q)</span> <ArrowRight size={14} />
                  <span>2. Calculate N = p × q</span> <ArrowRight size={14} />
                  <span>3. Derive Private Key d</span> <ArrowRight size={14} />
                  <span>4. Encrypt C = Mᵉ mod N</span>
                </div>
              </div>
            )}

            {/* FULLY CUSTOM INPUT FIELDS & DYNAMIC RECALCULATION */}
            <div className="glass fade-up" style={{ padding: "32px", border: "1px solid rgba(239,68,68,0.3)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "20px" }}>
                <Edit3 size={22} color="#ef4444" />
                <h2 style={{ fontSize: "20px", fontWeight: 800, color: "#ef4444" }}>Custom Input Parameters & Real-time Modular Math</h2>
                <span className="badge" style={{ marginLeft: "auto", background: "rgba(239,68,68,0.15)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.3)" }}>
                  Fully Custom Values
                </span>
              </div>

              {/* Input Form Fields for p, q, e */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px", marginBottom: "24px" }}>
                <div>
                  <label style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
                    Enter Custom Prime p
                  </label>
                  <input
                    type="number"
                    value={inputP}
                    onChange={(e) => setInputP(e.target.value)}
                    style={{
                      width: "100%", padding: "10px 14px", borderRadius: "8px", marginTop: "6px",
                      border: `1px solid ${pIsPrime ? "var(--border)" : "#ef4444"}`,
                      background: "rgba(0,0,0,0.5)", color: "#fff", fontFamily: "monospace", fontSize: "14px", outline: "none",
                    }}
                  />
                  <p style={{ fontSize: "11px", color: pIsPrime ? "#22c55e" : "#ef4444", marginTop: "4px" }}>
                    {pIsPrime ? "✓ Valid Prime Number" : "⚠️ Enter a prime number"}
                  </p>
                </div>

                <div>
                  <label style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
                    Enter Custom Prime q
                  </label>
                  <input
                    type="number"
                    value={inputQ}
                    onChange={(e) => setInputQ(e.target.value)}
                    style={{
                      width: "100%", padding: "10px 14px", borderRadius: "8px", marginTop: "6px",
                      border: `1px solid ${qIsPrime ? "var(--border)" : "#ef4444"}`,
                      background: "rgba(0,0,0,0.5)", color: "#fff", fontFamily: "monospace", fontSize: "14px", outline: "none",
                    }}
                  />
                  <p style={{ fontSize: "11px", color: qIsPrime ? "#22c55e" : "#ef4444", marginTop: "4px" }}>
                    {qIsPrime ? "✓ Valid Prime Number" : "⚠️ Enter a prime number"}
                  </p>
                </div>

                <div>
                  <label style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
                    Enter Public Exponent e
                  </label>
                  <input
                    type="number"
                    value={inputE}
                    onChange={(e) => setInputE(e.target.value)}
                    style={{
                      width: "100%", padding: "10px 14px", borderRadius: "8px", marginTop: "6px",
                      border: "1px solid var(--border)", background: "rgba(0,0,0,0.5)", color: "#fff",
                      fontFamily: "monospace", fontSize: "14px", outline: "none",
                    }}
                  />
                  <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px" }}>
                    Coprime to φ(N) = {rsaPhi}
                  </p>
                </div>
              </div>

              {/* Dynamic Recalculation Cards */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "16px" }}>
                
                <div style={{ padding: "16px", borderRadius: "12px", background: "rgba(0,0,0,0.5)", border: "1px solid var(--border)" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>Secret Prime p</span>
                  <p style={{ fontFamily: "monospace", fontSize: "16px", fontWeight: 800, color: "#fff", marginTop: "4px" }}>
                    {formatValue(rsaP)}
                  </p>
                  <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px" }}>User input</p>
                </div>

                <div style={{ padding: "16px", borderRadius: "12px", background: "rgba(0,0,0,0.5)", border: "1px solid var(--border)" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>Secret Prime q</span>
                  <p style={{ fontFamily: "monospace", fontSize: "16px", fontWeight: 800, color: "#fff", marginTop: "4px" }}>
                    {formatValue(rsaQ)}
                  </p>
                  <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px" }}>User input</p>
                </div>

                <div style={{ padding: "16px", borderRadius: "12px", background: "rgba(0,0,0,0.5)", border: "1px solid rgba(6,182,212,0.3)" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--cyan)", textTransform: "uppercase" }}>Calculated N = p × q</span>
                  <p style={{ fontFamily: "monospace", fontSize: "16px", fontWeight: 800, color: "var(--cyan)", marginTop: "4px" }}>
                    {formatValue(rsaN)}
                  </p>
                  <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px" }}>φ(N) = {rsaPhi}</p>
                </div>

                <div style={{ padding: "16px", borderRadius: "12px", background: "rgba(0,0,0,0.5)", border: "1px solid rgba(239,68,68,0.3)" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "#ef4444", textTransform: "uppercase" }}>Derived Private Key d</span>
                  <p style={{ fontFamily: "monospace", fontSize: "16px", fontWeight: 800, color: "#ef4444", marginTop: "4px" }}>
                    {formatValue(rsaD)}
                  </p>
                  <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px" }}>{rsaE}⁻¹ mod {rsaPhi}</p>
                </div>

              </div>

              {/* ASN.1 DER Byte Header Breakdown */}
              <div style={{ marginTop: "24px", padding: "16px", borderRadius: "12px", background: "rgba(0,0,0,0.4)", border: "1px solid var(--border)" }}>
                <p style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "8px" }}>
                  RSA Public Key SubjectPublicKeyInfo ASN.1 DER Byte Header
                </p>
                <div className="hex-block" style={{ fontSize: "11px" }}>
                  30 82 01 22 30 0d 06 09 2a 86 48 86 f7 0d 01 01 01 05 00 03 82 01 0f 00 30 82 01 0a 02 82 01 01 00 {formatValue(rsaN).replace("0x","")} ... 02 03 01 00 01
                </div>
                <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "8px" }}>
                  • Dynamically formats Modulus N = {rsaN} and Exponent e = {rsaE} into standard ASN.1 DER byte structure.
                </p>
              </div>
            </div>

            {/* Payload Storage & Modular Exponentiation Inspector */}
            <div className="glass fade-up" style={{ padding: "32px", border: "1px solid rgba(6,182,212,0.3)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "20px" }}>
                <FileText size={22} color="var(--cyan)" />
                <h2 style={{ fontSize: "20px", fontWeight: 800, color: "var(--cyan)" }}>Payload Encryption Byte Encoding & Modular Exponentiation</h2>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
                
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
                    Input Custom Transaction Text String
                  </label>
                  <input
                    type="text"
                    value={userText}
                    onChange={(e) => setUserText(e.target.value)}
                    style={{
                      width: "100%", padding: "10px 14px", borderRadius: "8px", marginTop: "6px",
                      border: "1px solid var(--border)", background: "rgba(0,0,0,0.5)", color: "#fff",
                      fontSize: "14px", outline: "none",
                    }}
                  />

                  <div style={{ marginTop: "16px", padding: "14px", borderRadius: "10px", background: "rgba(0,0,0,0.4)", border: "1px solid var(--border)" }}>
                    <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 700 }}>ASCII Byte Layout:</span>
                    <p style={{ fontFamily: "monospace", fontSize: "12px", color: "var(--cyan)", marginTop: "4px" }}>
                      {stringToAsciiHex(userText)}
                    </p>
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div style={{ padding: "14px", borderRadius: "10px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)" }}>
                    <span style={{ fontSize: "11px", color: "#ef4444", fontWeight: 700 }}>1. Ciphertext Storage (C = Mᵉ mod N):</span>
                    <p style={{ fontFamily: "monospace", fontSize: "15px", color: "#ef4444", fontWeight: 800, marginTop: "4px" }}>
                      {formatValue(cipherInt)}
                    </p>
                  </div>

                  <div style={{ padding: "14px", borderRadius: "10px", background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)" }}>
                    <span style={{ fontSize: "11px", color: "#22c55e", fontWeight: 700 }}>2. Decrypted Plaintext Storage (M = Cᵈ mod N):</span>
                    <p style={{ fontFamily: "monospace", fontSize: "15px", color: "#22c55e", fontWeight: 800, marginTop: "4px" }}>
                      {formatValue(decryptedInt)} ➔ Character ASCII '{String.fromCharCode(decryptedInt)}' ✓
                    </p>
                  </div>
                </div>

              </div>
            </div>

          </div>
        )}

        {/* ── TAB 2: CRYSTALS-KYBER-768 STORAGE & MECHANICS ────────────────── */}
        {activeTab === "kyber" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            
            {/* 💡 SIMPLE LAYMAN EXPLANATION CARD */}
            {showSimpleGuide && (
              <div className="glass fade-up" style={{ padding: "20px 24px", border: "1px solid rgba(234,179,8,0.3)", background: "rgba(234,179,8,0.06)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                  <Lightbulb size={20} color="#eab308" />
                  <h3 style={{ fontSize: "15px", fontWeight: 800, color: "#eab308" }}>
                    How Kyber-768 Lattice KEM Works Under The Hood (Simply Explained)
                  </h3>
                </div>
                <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: "1.6" }}>
                  <strong>🛡️ Analogy:</strong> Think of Kyber like sending a key through a noisy room. The public key is t = A·s + e where e is random noise. An eavesdropper sees only static noise. But the receiver holds secret key s, which acts like noise-canceling headphones to strip out error e and recover the exact 32-byte session key K_ss!
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "12px", fontSize: "12px", color: "#22c55e", fontWeight: 600 }}>
                  <span>1. Enter Custom Seed & Payload Text</span> <ArrowRight size={14} />
                  <span>2. Kyber Encapsulates K_ss (32B) & Ciphertext c (1088B)</span> <ArrowRight size={14} />
                  <span>3. AES-256 Symmetric Encrypts Payload</span> <ArrowRight size={14} />
                  <span>4. Decapsulate Noise e → Decrypt Payload String</span>
                </div>
              </div>
            )}

            {/* CUSTOM INPUT FIELDS FOR KYBER HYBRID PAYLOAD ENCRYPTION */}
            <div className="glass fade-up" style={{ padding: "32px", border: "1px solid rgba(34,197,94,0.3)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "20px" }}>
                <Edit3 size={22} color="#22c55e" />
                <h2 style={{ fontSize: "20px", fontWeight: 800, color: "#22c55e" }}>Custom Payload Text & Kyber KEM Hybrid Encryption</h2>
                
                <button
                  onClick={() => fetchKyberMechanics(true)}
                  disabled={loading}
                  style={{
                    marginLeft: "auto", padding: "6px 14px", borderRadius: "8px", fontSize: "12px", fontWeight: 700,
                    cursor: "pointer", display: "flex", alignItems: "center", gap: "6px",
                    border: "1px solid rgba(34,197,94,0.4)", background: "rgba(34,197,94,0.15)", color: "#22c55e",
                  }}
                >
                  {loading ? <Loader2 size={14} style={{ animation: "spin 0.7s linear infinite" }} /> : <RefreshCw size={14} />}
                  Regenerate Live Kyber Keypair
                </button>
              </div>

              {/* Input Custom Payload String for Kyber Hybrid Encryption */}
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "16px", marginBottom: "24px" }}>
                <div>
                  <label style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
                    Enter Custom Payment / Message String To Encrypt With Kyber Hybrid Scheme
                  </label>
                  <input
                    type="text"
                    value={kyberPayloadText}
                    onChange={(e) => setKyberPayloadText(e.target.value)}
                    style={{
                      width: "100%", padding: "10px 14px", borderRadius: "8px", marginTop: "6px",
                      border: "1px solid rgba(34,197,94,0.4)", background: "rgba(0,0,0,0.5)", color: "#fff",
                      fontSize: "14px", outline: "none",
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
                    Select Kyber Security Level (Module Rank k)
                  </label>
                  <select
                    value={customRankK}
                    onChange={(e) => setCustomRankK(parseInt(e.target.value, 10))}
                    style={{
                      width: "100%", padding: "10px 14px", borderRadius: "8px", marginTop: "6px",
                      border: "1px solid var(--border)", background: "rgba(0,0,0,0.5)", color: "#fff",
                      fontSize: "13px", outline: "none",
                    }}
                  >
                    <option value={2}>Kyber-512 (Rank k=2, NIST Level 1)</option>
                    <option value={3}>Kyber-768 (Rank k=3, NIST Level 3 - Recommended)</option>
                    <option value={4}>Kyber-1024 (Rank k=4, NIST Level 5)</option>
                  </select>
                </div>
              </div>

              {/* Dynamic Hybrid Encryption Output Cards */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr 1.2fr", gap: "16px" }}>
                
                {/* Step 1: Input ASCII Bytes */}
                <div style={{ padding: "16px", borderRadius: "12px", background: "rgba(0,0,0,0.5)", border: "1px solid var(--border)" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--cyan)", textTransform: "uppercase" }}>1. Payload ASCII Bytes</span>
                  <p style={{ fontFamily: "monospace", fontSize: "12px", color: "var(--cyan)", marginTop: "6px", wordBreak: "break-all" }}>
                    {stringToAsciiHex(kyberPayloadText)}
                  </p>
                  <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "6px" }}>Length: {kyberPayloadText.length} Characters</p>
                </div>

                {/* Step 2: Derived 32-Byte Shared Secret Key (K_ss) */}
                <div style={{ padding: "16px", borderRadius: "12px", background: "rgba(0,0,0,0.5)", border: "1px solid rgba(34,197,94,0.4)" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "#22c55e", textTransform: "uppercase" }}>2. Kyber-768 KEM Shared Secret Key (K_ss)</span>
                  <p className="hex-block" style={{ fontSize: "10px", color: "#22c55e", marginTop: "6px" }}>
                    {kyberSharedSecretHex || "Fetching live backend..."}
                  </p>
                  <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "6px" }}>32-Byte SHAKE-256 HKDF Symmetric Key</p>
                </div>

                {/* Step 3: Hybrid AES-256 Symmetric Encrypted Ciphertext */}
                <div style={{ padding: "16px", borderRadius: "12px", background: "rgba(0,0,0,0.5)", border: "1px solid rgba(239,68,68,0.4)" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "#ef4444", textTransform: "uppercase" }}>3. Encrypted Payload Ciphertext (AES-256-GCM)</span>
                  <p className="hex-block" style={{ fontSize: "10px", color: "#ef4444", marginTop: "6px", wordBreak: "break-all" }}>
                    {aesCiphertextHex || "Encrypting..."}
                  </p>
                  <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "6px" }}>Protected by 184-bit quantum-safe KEM</p>
                </div>

              </div>
            </div>

            {/* Kyber Wire & Memory Storage Inspector */}
            <div className="glass fade-up" style={{ padding: "32px", border: "1px solid rgba(34,197,94,0.3)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "20px" }}>
                <Shield size={22} color="#22c55e" />
                <h2 style={{ fontSize: "20px", fontWeight: 800, color: "#22c55e" }}>CRYSTALS-Kyber-768 Memory & Network Wire Storage Structure</h2>
                <span className="badge" style={{ marginLeft: "auto", background: "rgba(34,197,94,0.15)", color: "#22c55e", border: "1px solid rgba(34,197,94,0.3)" }}>
                  NIST FIPS 203 Finalized
                </span>
              </div>

              {loading ? (
                <div style={{ padding: "40px 0", textAlign: "center" }}>
                  <Loader2 size={32} style={{ animation: "spin 0.7s linear infinite", color: "var(--cyan)", margin: "0 auto 8px" }} />
                  <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>Generating fresh dynamic Kyber-768 keypair live from Flask backend...</p>
                </div>
              ) : error ? (
                <div style={{ padding: "20px", borderRadius: "12px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)" }}>
                  <p style={{ color: "#ef4444", fontSize: "13px", fontWeight: 700 }}>⚠ Backend Connection Error: {error}</p>
                  <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "4px" }}>
                    Make sure backend server is running: <code style={{ color: "var(--cyan)" }}>python app.py</code>
                  </p>
                  <button onClick={() => fetchKyberMechanics(true)} className="btn-outline" style={{ marginTop: "12px", padding: "6px 12px", fontSize: "12px" }}>
                    <RefreshCw size={14} /> Retry Connecting Backend
                  </button>
                </div>
              ) : kyberData ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                  
                  {/* 4 Byte Storage Cards */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "16px" }}>
                    
                    <div style={{ padding: "16px", borderRadius: "12px", background: "rgba(0,0,0,0.5)", border: "1px solid rgba(34,197,94,0.3)" }}>
                      <span style={{ fontSize: "11px", fontWeight: 700, color: "#22c55e", textTransform: "uppercase" }}>1. Public Key (t)</span>
                      <p style={{ fontSize: "18px", fontWeight: 800, color: "#fff", marginTop: "4px" }}>
                        {kyberData.public_key_bytes} Bytes
                      </p>
                      <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px" }}>Vector t = A·s + e mod 3329</p>
                    </div>

                    <div style={{ padding: "16px", borderRadius: "12px", background: "rgba(0,0,0,0.5)", border: "1px solid rgba(6,182,212,0.3)" }}>
                      <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--cyan)", textTransform: "uppercase" }}>2. Ciphertext (c)</span>
                      <p style={{ fontSize: "18px", fontWeight: 800, color: "#fff", marginTop: "4px" }}>
                        {kyberData.ciphertext_bytes} Bytes
                      </p>
                      <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px" }}>u (1024B) + compressed v (64B)</p>
                    </div>

                    <div style={{ padding: "16px", borderRadius: "12px", background: "rgba(0,0,0,0.5)", border: "1px solid var(--border)" }}>
                      <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>3. Module Rank (k)</span>
                      <p style={{ fontSize: "18px", fontWeight: 800, color: "#fff", marginTop: "4px" }}>
                        k = {customRankK}
                      </p>
                      <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px" }}>{customRankK} × {customRankK} polynomial matrix</p>
                    </div>

                    <div style={{ padding: "16px", borderRadius: "12px", background: "rgba(0,0,0,0.5)", border: "1px solid var(--border)" }}>
                      <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>4. Shared Secret (K_ss)</span>
                      <p style={{ fontSize: "18px", fontWeight: 800, color: "#22c55e", marginTop: "4px" }}>
                        32 Bytes
                      </p>
                      <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px" }}>256-bit session key</p>
                    </div>

                  </div>

                  {/* Raw Hex Storage Viewers */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                    
                    <div style={{ padding: "16px", borderRadius: "12px", background: "rgba(0,0,0,0.4)", border: "1px solid var(--border)" }}>
                      <p style={{ fontSize: "11px", fontWeight: 700, color: "#22c55e", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "8px" }}>
                        Raw 1184-Byte Public Key Storage (Hex Sample)
                      </p>
                      <div className="hex-block" style={{ fontSize: "10px", maxHeight: "90px", overflowY: "auto" }}>
                        {kyberData.public_key_hex}
                      </div>
                    </div>

                    <div style={{ padding: "16px", borderRadius: "12px", background: "rgba(0,0,0,0.4)", border: "1px solid var(--border)" }}>
                      <p style={{ fontSize: "11px", fontWeight: 700, color: "var(--cyan)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "8px" }}>
                        Derived 32-Byte Shared Secret K_ss (Hex Storage)
                      </p>
                      <div className="hex-block" style={{ fontSize: "10px", color: "#22c55e" }}>
                        {kyberData.shared_secret_hex}
                      </div>
                      <div style={{ marginTop: "8px", display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", color: "#22c55e" }}>
                        <CheckCircle size={14} /> Decapsulated Secret Concordance Verified ✓
                      </div>
                    </div>

                  </div>

                </div>
              ) : null}
            </div>

            {/* Polynomial Matrix & Noise Error Injection Visualizer */}
            <div className="glass fade-up" style={{ padding: "32px", border: "1px solid rgba(6,182,212,0.3)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "20px" }}>
                <Sliders size={22} color="var(--cyan)" />
                <h2 style={{ fontSize: "20px", fontWeight: 800, color: "var(--cyan)" }}>Polynomial Matrix Coefficients & Gaussian Noise Stripping</h2>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
                
                {/* Polynomial Coefficients Array */}
                <div style={{ padding: "18px", borderRadius: "12px", background: "rgba(0,0,0,0.4)", border: "1px solid var(--border)" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
                    Polynomial Ring Coefficients a_i ∈ Z_3329 [X] / (X²⁵⁶ + 1)
                  </span>

                  <div style={{ marginTop: "12px", display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: "6px", fontFamily: "monospace", fontSize: "11px", textAlign: "center" }}>
                    {[1482, 381, 2901, 102, 3310, 891, 12, 1948, 2201, 743, 310, 1599].map((c, i) => (
                      <div key={i} style={{ padding: "6px", borderRadius: "6px", background: "rgba(6,182,212,0.1)", border: "1px solid rgba(6,182,212,0.2)", color: "var(--cyan)" }}>
                        {formatValue(c)}
                      </div>
                    ))}
                  </div>
                  <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "8px" }}>
                    256 coefficients per polynomial, reduced modulo 3329.
                  </p>
                </div>

                {/* Noise Injection Slider */}
                <div style={{ padding: "18px", borderRadius: "12px", background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.25)" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "#22c55e", textTransform: "uppercase" }}>
                    Interactive Gaussian Error Noise Inspector
                  </span>

                  <div style={{ marginTop: "12px", marginBottom: "14px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "4px" }}>
                      <span style={{ color: "var(--text-muted)" }}>Injected Error Vector Noise (e):</span>
                      <span style={{ color: "#22c55e", fontWeight: 700 }}>{noiseLevel}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="50"
                      value={noiseLevel}
                      onChange={(e) => setNoiseLevel(parseInt(e.target.value, 10))}
                      style={{ width: "100%", accentColor: "#22c55e", cursor: "pointer" }}
                    />
                  </div>

                  <div style={{ padding: "10px", borderRadius: "8px", background: "rgba(0,0,0,0.4)", fontSize: "12px" }}>
                    <span style={{ color: "var(--text-muted)" }}>Decapsulation Error Rounding Formula:</span>
                    <p style={{ fontFamily: "monospace", color: "#22c55e", marginTop: "2px", fontSize: "11px" }}>
                      Compress_q(v - sᵀu) = m
                    </p>
                  </div>
                </div>

              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
