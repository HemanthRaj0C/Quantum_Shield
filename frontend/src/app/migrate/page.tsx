"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import {
  Activity, CheckCircle, ArrowRight, Download, Loader2, Code, Shield,
  Layers, Search, ShieldAlert, ShieldCheck, AlertTriangle, FileText,
  Terminal, Database, Power, RefreshCw, Lock, Unlock, Zap, Clock, Hash, Eye,
} from "lucide-react";

/* ─── Types ──────────────────────────────────────────────────────────────── */
interface ScanResult {
  algorithm: string;
  risk_level: "HIGH" | "MEDIUM" | "LOW";
  risk_color: "red" | "orange" | "green";
  reason: string;
  recommended_replacement: string;
  action_required: boolean;
}
interface MigrationStep { step: number; title: string; description: string; status: string; }
interface MigrationResponse { current_algorithm: string; scan_result: ScanResult; steps: MigrationStep[]; generated_at: string; }
interface VaultRecord {
  id: string; timestamp: string; merchant?: string; amount?: number; method?: string;
  payment_summary?: string; mode: string; status: "PROTECTED" | "EXPOSED"; tx_hash: string;
  raw_payload?: { method?: string; amount?: number; rsa_encrypted_key?: string; xor_encrypted_payload?: string; rsa_config?: { N?: number; p?: number; q?: number; e?: number; }; };
}
interface ProxyStatus { service: string; port: number; mode: string; pqc_active: boolean; harvested_count: number; active_since: string; }

const ALGORITHMS = ["RSA-2048","RSA-4096","ECDSA-P256","ECDH-P256","AES-128","AES-256","SHA-1","CRYSTALS-Kyber-768"];
type Tab = "vault" | "proxy" | "audit";

/* ─── Tab: Harvest Vault ─────────────────────────────────────────────────── */
function HarvestVaultTab() {
  const [vault, setVault] = useState<VaultRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  async function fetchVault() {
    setLoading(true);
    try {
      const res = await fetch("http://localhost:8443/api/proxy/vault");
      if (res.ok) { const data = await res.json(); setVault(data.vault || []); }
    } catch { /* proxy may be starting */ }
    finally { setLoading(false); }
  }

  async function clearVault() {
    setClearing(true);
    try { await fetch("http://localhost:8443/api/proxy/vault/clear", { method: "POST" }); setVault([]); }
    catch { /* ignore */ }
    finally { setClearing(false); }
  }

  useEffect(() => { fetchVault(); }, []);

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"24px", flexWrap:"wrap", gap:"12px" }}>
        <div>
          <h2 style={{ fontSize:"20px", fontWeight:800, marginBottom:"4px" }}>Intercepted Transaction Vault</h2>
          <p style={{ fontSize:"13px", color:"var(--text-muted)" }}>Every payment flowing through the proxy on port <code style={{ color:"var(--cyan)" }}>8443</code> is logged here.</p>
        </div>
        <div style={{ display:"flex", gap:"10px" }}>
          <button onClick={fetchVault} disabled={loading} suppressHydrationWarning className="btn-outline" style={{ padding:"8px 16px", fontSize:"13px" }}>
            <RefreshCw size={14} style={{ animation: loading ? "spin 0.7s linear infinite" : "none" }} /> Refresh
          </button>
          <button onClick={clearVault} disabled={clearing || vault.length === 0} suppressHydrationWarning className="btn-outline" style={{ padding:"8px 16px", fontSize:"13px", borderColor:"rgba(239,68,68,0.4)", color:"#ef4444" }}>
            {clearing ? <Loader2 size={14} style={{ animation:"spin 0.7s linear infinite" }} /> : <Database size={14} />} Clear Vault
          </button>
        </div>
      </div>

      {loading ? (
        <div className="glass" style={{ padding:"64px", textAlign:"center" }}>
          <Loader2 size={32} color="var(--cyan)" style={{ margin:"0 auto 12px", animation:"spin 0.7s linear infinite" }} />
          <p style={{ color:"var(--text-secondary)" }}>Connecting to proxy vault...</p>
        </div>
      ) : vault.length === 0 ? (
        <div className="glass" style={{ padding:"64px", textAlign:"center" }}>
          <Database size={40} color="var(--text-muted)" style={{ margin:"0 auto 16px", opacity:0.4 }} />
          <h3 style={{ fontSize:"18px", fontWeight:700, marginBottom:"8px" }}>No Transactions Captured Yet</h3>
          <p style={{ color:"var(--text-muted)", fontSize:"14px" }}>
            Go to <strong style={{ color:"var(--cyan)" }}>ShopEasy (localhost:3001)</strong> and complete a payment to see it here.
          </p>
        </div>
      ) : (
        <div style={{ display:"flex", flexDirection:"column", gap:"12px" }}>
          {vault.map((tx) => {
            const isExposed = tx.status === "EXPOSED";
            const isOpen = expanded === tx.id;
            return (
              <div key={tx.id} className="glass" onClick={() => setExpanded(isOpen ? null : tx.id)}
                style={{ padding:"20px 24px", cursor:"pointer", transition:"all 0.2s",
                  border:`1px solid ${isExposed ? "rgba(239,68,68,0.3)" : "rgba(34,197,94,0.25)"}`,
                  background: isExposed ? "rgba(239,68,68,0.04)" : "rgba(34,197,94,0.04)" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:"12px" }}>
                  <div style={{ display:"flex", alignItems:"center", gap:"16px" }}>
                    {isExposed ? <Unlock size={22} color="#ef4444" /> : <Lock size={22} color="#22c55e" />}
                    <div>
                      <div style={{ display:"flex", alignItems:"center", gap:"8px", marginBottom:"3px" }}>
                        <span style={{ fontWeight:700, fontSize:"15px" }}>{tx.id}</span>
                        <span style={{ padding:"2px 8px", borderRadius:"4px", fontSize:"10px", fontWeight:800, textTransform:"uppercase" as const,
                          background: isExposed ? "rgba(239,68,68,0.15)" : "rgba(34,197,94,0.15)",
                          color: isExposed ? "#ef4444" : "#22c55e" }}>
                          {tx.status}
                        </span>
                      </div>
                      <p style={{ fontSize:"12px", color:"var(--text-muted)" }}>
                        {tx.timestamp} · {tx.merchant || "ShopEasy Store"} · {(tx.method || tx.raw_payload?.method || "card").toString().toUpperCase()} · ₹{tx.amount ?? tx.raw_payload?.amount ?? 2999}
                      </p>
                    </div>
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:"12px" }}>
                    <span style={{ fontSize:"12px", color:"var(--text-muted)", fontFamily:"monospace" }}>{tx.mode}</span>
                    <Eye size={14} color="var(--text-muted)" style={{ opacity:0.5 }} />
                  </div>
                </div>

                {isOpen && (
                  <div style={{ marginTop:"16px", paddingTop:"16px", borderTop:"1px solid var(--border)", display:"grid", gridTemplateColumns:"1fr 1fr", gap:"12px" }}>
                    <div style={{ padding:"12px", borderRadius:"8px", background:"rgba(0,0,0,0.4)" }}>
                      <p style={{ fontSize:"10px", fontWeight:700, color:"var(--text-muted)", textTransform:"uppercase" as const, marginBottom:"4px" }}>TX Hash</p>
                      <p style={{ fontFamily:"monospace", fontSize:"11px", color:"var(--text-secondary)", wordBreak:"break-all" as const }}>{tx.tx_hash}</p>
                    </div>
                    <div style={{ padding:"12px", borderRadius:"8px", background:"rgba(0,0,0,0.4)" }}>
                      <p style={{ fontSize:"10px", fontWeight:700, color:"var(--text-muted)", textTransform:"uppercase" as const, marginBottom:"4px" }}>RSA Ciphertext (k^e mod N)</p>
                      <p style={{ fontFamily:"monospace", fontSize:"11px", color: isExposed ? "#ef4444" : "#22c55e", wordBreak:"break-all" as const }}>
                        {tx.raw_payload?.rsa_encrypted_key ? `c = ${tx.raw_payload.rsa_encrypted_key} (N=${tx.raw_payload?.rsa_config?.N})` : "—"}
                      </p>
                    </div>
                    <div style={{ padding:"12px", borderRadius:"8px", background:"rgba(0,0,0,0.4)", gridColumn:"1/-1" }}>
                      <p style={{ fontSize:"10px", fontWeight:700, color:"var(--text-muted)", textTransform:"uppercase" as const, marginBottom:"4px" }}>XOR-Encrypted Payload (first 64 bytes)</p>
                      <p style={{ fontFamily:"monospace", fontSize:"11px", color:"var(--text-secondary)", wordBreak:"break-all" as const }}>
                        {tx.raw_payload?.xor_encrypted_payload?.slice(0, 128) ?? "—"}...
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ─── Tab: Proxy Control ─────────────────────────────────────────────────── */
function ProxyControlTab() {
  const [status, setStatus] = useState<ProxyStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [lastAction, setLastAction] = useState<string | null>(null);

  async function fetchStatus() {
    setLoading(true);
    try {
      const res = await fetch("http://localhost:8443/api/proxy/status");
      if (res.ok) setStatus(await res.json());
      else setStatus(null);
    } catch { setStatus(null); }
    finally { setLoading(false); }
  }

  async function toggleMode(newMode: "RSA_ONLY" | "KYBER_PQC") {
    setToggling(true);
    try {
      const res = await fetch("http://localhost:8443/api/proxy/activate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: newMode }),
      });
      if (res.ok) {
        const data = await res.json();
        setLastAction(`Switched to ${data.mode} at ${data.active_since}`);
        await fetchStatus();
      }
    } catch { /* ignore */ }
    finally { setToggling(false); }
  }

  useEffect(() => { fetchStatus(); }, []);

  const isKyber = status?.pqc_active;

  return (
    <div>
      <div style={{ marginBottom:"24px" }}>
        <h2 style={{ fontSize:"20px", fontWeight:800, marginBottom:"4px" }}>Live Proxy Mode Controller</h2>
        <p style={{ fontSize:"13px", color:"var(--text-muted)" }}>
          Toggle QuantumShield Reverse Proxy between classical RSA (vulnerable) and Kyber-768 PQC (quantum-safe) in real time.
        </p>
      </div>

      {loading ? (
        <div className="glass" style={{ padding:"64px", textAlign:"center" }}>
          <Loader2 size={32} color="var(--cyan)" style={{ margin:"0 auto 12px", animation:"spin 0.7s linear infinite" }} />
          <p style={{ color:"var(--text-secondary)" }}>Connecting to proxy at localhost:8443...</p>
        </div>
      ) : !status ? (
        <div className="glass" style={{ padding:"40px", textAlign:"center" }}>
          <AlertTriangle size={36} color="#f97316" style={{ margin:"0 auto 12px" }} />
          <h3 style={{ fontSize:"16px", fontWeight:700, marginBottom:"8px" }}>Proxy Not Reachable</h3>
          <p style={{ fontSize:"13px", color:"var(--text-muted)", marginBottom:"16px" }}>
            Make sure <code style={{ color:"var(--cyan)" }}>python proxy_server.py</code> is running in the backend folder.
          </p>
          <button onClick={fetchStatus} className="btn-outline" style={{ padding:"8px 20px" }}>
            <RefreshCw size={14} /> Retry Connection
          </button>
        </div>
      ) : (
        <div style={{ display:"flex", flexDirection:"column", gap:"24px" }}>
          {/* Big mode badge */}
          <div className="glass" style={{ padding:"40px", textAlign:"center",
            border:`2px solid ${isKyber ? "rgba(34,197,94,0.4)" : "rgba(239,68,68,0.4)"}`,
            background: isKyber ? "rgba(34,197,94,0.05)" : "rgba(239,68,68,0.05)" }}>
            {isKyber ? <ShieldCheck size={56} color="#22c55e" style={{ margin:"0 auto 16px" }} /> : <ShieldAlert size={56} color="#ef4444" style={{ margin:"0 auto 16px" }} />}
            <h2 style={{ fontSize:"28px", fontWeight:900, marginBottom:"8px", color: isKyber ? "#22c55e" : "#ef4444" }}>
              {isKyber ? "QUANTUM-SAFE MODE" : "VULNERABLE MODE"}
            </h2>
            <p style={{ fontSize:"15px", color:"var(--text-secondary)", marginBottom:"6px" }}>
              {isKyber ? "Proxy wrapping all transactions with CRYSTALS-Kyber-768 KEM envelope" : "Proxy logging RSA-2048 ciphertext — exposed to Shor's Algorithm"}
            </p>
            <p style={{ fontSize:"12px", color:"var(--text-muted)" }}>Active since: {status.active_since} · {status.harvested_count} transactions harvested</p>
          </div>

          {/* Toggle buttons */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"16px" }}>
            {[
              { mode:"RSA_ONLY" as const, icon:<Unlock size={28} />, label:"RSA-2048 Only", sub:"Classical RSA — Vulnerable to Shor's", color:"#ef4444", active:!isKyber },
              { mode:"KYBER_PQC" as const, icon: toggling ? <Loader2 size={28} style={{ animation:"spin 0.7s linear infinite" }} /> : <Lock size={28} />, label:"CRYSTALS-Kyber-768", sub:"Post-Quantum Safe — NIST FIPS 203", color:"#22c55e", active:Boolean(isKyber) },
            ].map(({ mode, icon, label, sub, color, active }) => (
              <button key={mode} onClick={() => toggleMode(mode)} disabled={toggling || active} suppressHydrationWarning
                style={{ padding:"20px", borderRadius:"14px", cursor: active ? "default" : "pointer",
                  border:`2px solid ${active ? `${color}99` : "var(--border)"}`,
                  background: active ? `${color}18` : "rgba(255,255,255,0.02)",
                  color: active ? color : "var(--text-muted)", fontWeight:700, fontSize:"15px",
                  display:"flex", flexDirection:"column" as const, alignItems:"center", gap:"10px",
                  transition:"all 0.2s", opacity: active ? 1 : 0.6 }}>
                {icon}
                {label}
                <span style={{ fontSize:"11px", fontWeight:500, opacity:0.8 }}>{sub}</span>
                {active && (
                  <span style={{ padding:"3px 10px", borderRadius:"4px", fontSize:"10px", fontWeight:800,
                    background:`${color}33`, color, display:"flex", alignItems:"center", gap:"4px" }}>
                    <CheckCircle size={10} /> CURRENT
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Stats row */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(3, 1fr)", gap:"14px" }}>
            {[
              { icon:<Power size={16} />, label:"Service", value:status.service },
              { icon:<Hash size={16} />, label:"Port", value:`localhost:${status.port}` },
              { icon:<Clock size={16} />, label:"Transactions Logged", value:`${status.harvested_count}` },
            ].map((item, i) => (
              <div key={i} style={{ padding:"16px", borderRadius:"10px", background:"rgba(255,255,255,0.03)", border:"1px solid var(--border)" }}>
                <div style={{ display:"flex", alignItems:"center", gap:"8px", marginBottom:"6px" }}>
                  <span style={{ color:"var(--cyan)" }}>{item.icon}</span>
                  <span style={{ fontSize:"11px", fontWeight:700, textTransform:"uppercase" as const, letterSpacing:"0.06em", color:"var(--text-muted)" }}>{item.label}</span>
                </div>
                <p style={{ fontSize:"13px", fontWeight:600, color:"#fff" }}>{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Tab: Algorithm Audit ───────────────────────────────────────────────── */
function AlgorithmAuditTab() {
  const searchParams = useSearchParams();
  const [selectedAlgo, setSelectedAlgo] = useState<string>(searchParams.get("algo") || "RSA-2048");
  const [customAlgo, setCustomAlgo]     = useState<string>("");
  const [loading, setLoading]           = useState(false);
  const [downloading, setDownloading]   = useState(false);
  const [plan, setPlan]                 = useState<MigrationResponse | null>(null);
  const [error, setError]               = useState<string | null>(null);
  const [codeLang, setCodeLang]         = useState<"python" | "node">("python");

  async function auditAndMigrate(algoName: string) {
    if (!algoName) return;
    setLoading(true); setError(null);
    try {
      const res = await fetch("/api/migrate", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ algorithm: algoName }) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setPlan(await res.json());
    } catch (err) { setError(err instanceof Error ? err.message : "Failed to load migration assessment"); }
    finally { setLoading(false); }
  }

  useEffect(() => { auditAndMigrate(selectedAlgo); }, [selectedAlgo]);

  async function handleDownloadPDF() {
    setDownloading(true);
    try {
      const target = customAlgo || selectedAlgo;
      const res = await fetch("/api/report", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ algorithm: target }) });
      if (!res.ok) throw new Error("Failed to generate PDF");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url;
      a.download = `QuantumShield_Migration_${target}.pdf`;
      document.body.appendChild(a); a.click(); a.remove();
    } catch { alert("Failed to download PDF report"); }
    finally { setDownloading(false); }
  }

  const getRiskIcon = (level: string) => {
    if (level === "HIGH")   return <ShieldAlert size={28} color="#ef4444" />;
    if (level === "MEDIUM") return <AlertTriangle size={28} color="#f97316" />;
    return <ShieldCheck size={28} color="#22c55e" />;
  };
  const getRiskBadge = (level: string) => {
    if (level === "HIGH")   return <span className="badge badge-red"><ShieldAlert size={12} /> HIGH QUANTUM RISK</span>;
    if (level === "MEDIUM") return <span className="badge badge-orange"><AlertTriangle size={12} /> MEDIUM RISK</span>;
    return <span className="badge badge-green"><ShieldCheck size={12} /> QUANTUM SAFE</span>;
  };

  return (
    <div>
      <div className="glass" style={{ padding:"28px", marginBottom:"28px" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"16px", flexWrap:"wrap", gap:"12px" }}>
          <div>
            <h2 style={{ fontSize:"18px", fontWeight:700, marginBottom:"4px" }}>Select Algorithm to Audit</h2>
            <p style={{ fontSize:"12px", color:"var(--text-muted)" }}>Choose a preset standard or enter a custom algorithm</p>
          </div>
        </div>
        <div style={{ display:"flex", flexWrap:"wrap", gap:"8px", marginBottom:"20px" }}>
          {ALGORITHMS.map((algo) => {
            const active = selectedAlgo === algo && !customAlgo;
            return (
              <button key={algo} type="button" onClick={() => { setSelectedAlgo(algo); setCustomAlgo(""); auditAndMigrate(algo); }}
                style={{ padding:"8px 14px", borderRadius:"8px", fontSize:"13px", fontWeight:600, cursor:"pointer", transition:"all 0.2s",
                  border:`1px solid ${active ? "var(--cyan)" : "var(--border)"}`,
                  background: active ? "var(--cyan-glow)" : "rgba(255,255,255,0.02)",
                  color: active ? "var(--cyan)" : "var(--text-secondary)" }}>
                {algo}
              </button>
            );
          })}
        </div>
        <div style={{ display:"flex", gap:"12px", alignItems:"center" }}>
          <input type="text" placeholder="Or enter custom algorithm (e.g. RSA-1024, Ed25519)..." value={customAlgo}
            onChange={(e) => setCustomAlgo(e.target.value)}
            style={{ flex:1, padding:"10px 14px", borderRadius:"10px", border:"1px solid var(--border)", background:"rgba(255,255,255,0.03)", color:"#fff", fontSize:"14px", outline:"none" }} />
          {customAlgo && (
            <button onClick={() => auditAndMigrate(customAlgo)} className="btn-outline" style={{ padding:"10px 18px", fontSize:"13px" }}>
              <Search size={14} /> Audit
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div className="glass" style={{ padding:"64px", textAlign:"center" }}>
          <Loader2 size={40} color="var(--cyan)" style={{ margin:"0 auto 16px", animation:"spin 0.7s linear infinite" }} />
          <p style={{ fontSize:"16px", fontWeight:600 }}>Analyzing cryptographic dependencies...</p>
        </div>
      )}

      {error && (
        <div style={{ padding:"16px", borderRadius:"10px", background:"rgba(239,68,68,0.1)", border:"1px solid rgba(239,68,68,0.3)", color:"#ef4444", marginBottom:"24px" }}>⚠ {error}</div>
      )}

      {plan && !loading && (
        <div style={{ display:"flex", flexDirection:"column", gap:"28px" }}>
          <div className="glass" style={{ padding:"32px",
            border:`1px solid ${plan.scan_result.risk_color === "red" ? "rgba(239,68,68,0.3)" : plan.scan_result.risk_color === "orange" ? "rgba(249,115,22,0.3)" : "rgba(34,197,94,0.3)"}`,
            background: plan.scan_result.risk_color === "red" ? "rgba(239,68,68,0.04)" : plan.scan_result.risk_color === "orange" ? "rgba(249,115,22,0.04)" : "rgba(34,197,94,0.04)" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:"20px" }}>
              <div style={{ display:"flex", alignItems:"center", gap:"14px" }}>
                {getRiskIcon(plan.scan_result.risk_level)}
                <div>
                  <h2 style={{ fontSize:"22px", fontWeight:800 }}>{plan.current_algorithm}</h2>
                  <p style={{ fontSize:"12px", color:"var(--text-muted)" }}>Post-Quantum Cryptographic Assessment</p>
                </div>
              </div>
              {getRiskBadge(plan.scan_result.risk_level)}
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"20px" }}>
              <div style={{ padding:"16px", borderRadius:"10px", background:"rgba(0,0,0,0.3)", border:"1px solid var(--border)" }}>
                <span style={{ fontSize:"11px", fontWeight:700, color:"var(--text-muted)", textTransform:"uppercase" as const, letterSpacing:"0.08em" }}>Mathematical Risk Reason</span>
                <p style={{ fontSize:"13px", color:"var(--text-secondary)", marginTop:"6px", lineHeight:"1.6" }}>{plan.scan_result.reason}</p>
              </div>
              <div style={{ padding:"16px", borderRadius:"10px", background:"rgba(6,182,212,0.06)", border:"1px solid rgba(6,182,212,0.2)" }}>
                <span style={{ fontSize:"11px", fontWeight:700, color:"var(--cyan)", textTransform:"uppercase" as const, letterSpacing:"0.08em" }}>NIST Recommended Replacement</span>
                <p style={{ fontSize:"16px", fontWeight:700, color:"#fff", marginTop:"6px" }}>{plan.scan_result.recommended_replacement}</p>
              </div>
            </div>
          </div>

          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"28px", alignItems:"stretch" }}>
            <div className="glass" style={{ padding:"28px", display:"flex", flexDirection:"column", justifyContent:"space-between" }}>
              <div>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"16px", flexWrap:"wrap", gap:"10px" }}>
                  <div style={{ display:"flex", alignItems:"center", gap:"8px" }}>
                    <Code size={18} color="var(--cyan)" />
                    <h3 style={{ fontSize:"16px", fontWeight:700 }}>Deploy &amp; Integration Tooling</h3>
                  </div>
                  <div style={{ display:"flex", gap:"6px" }}>
                    {(["pip", "npx", "cloud"] as const).map((lang) => (
                      <button key={lang} onClick={() => setCodeLang(lang as any)}
                        style={{ padding:"4px 10px", borderRadius:"6px", fontSize:"12px", fontWeight:600, cursor:"pointer",
                          border:`1px solid ${codeLang === (lang as any) ? "var(--cyan)" : "var(--border)"}`,
                          background: codeLang === (lang as any) ? "var(--cyan-glow)" : "transparent",
                          color: codeLang === (lang as any) ? "var(--cyan)" : "var(--text-muted)" }}>
                        {lang === "pip" ? "pip (PyPI)" : lang === "npx" ? "npx (npm)" : "Cloud Edge"}
                      </button>
                    ))}
                  </div>
                </div>

                {codeLang === ("pip" as any) || codeLang === "python" ? (
                  <div>
                    <p style={{ fontSize:"12px", color:"var(--text-secondary)", marginBottom:"10px" }}>Run zero-code-change Post-Quantum proxy via Python PyPI package:</p>
                    <div style={{ fontFamily:"monospace", fontSize:"11.5px", background:"rgba(0,0,0,0.5)", borderRadius:"10px", padding:"14px 16px", border:"1px solid var(--border)", lineHeight:"1.8", overflowX:"auto" }}>
                      <div style={{ color:"var(--cyan)", marginBottom:"4px" }}># Install QuantumShield Reverse Proxy CLI</div>
                      <div style={{ color:"#f8fafc", marginBottom:"10px" }}>pip install quantumshield-proxy</div>
                      <div style={{ color:"#22c55e", marginBottom:"4px" }}># Run proxy in front of your web app (ML-KEM-768 PQC Mode)</div>
                      <div style={{ color:"#f8fafc" }}>quantumshield-proxy \</div>
                      <div style={{ color:"#f8fafc", paddingLeft:"12px" }}>--upstream http://localhost:3001 \</div>
                      <div style={{ color:"#f8fafc", paddingLeft:"12px" }}>--port 8443 --mode KYBER_PQC</div>
                    </div>
                  </div>
                ) : codeLang === ("npx" as any) || codeLang === "node" ? (
                  <div>
                    <p style={{ fontSize:"12px", color:"var(--text-secondary)", marginBottom:"10px" }}>Execute instantly via Node.js npm runner (pure JS ML-KEM-768):</p>
                    <div style={{ fontFamily:"monospace", fontSize:"11.5px", background:"rgba(0,0,0,0.5)", borderRadius:"10px", padding:"14px 16px", border:"1px solid var(--border)", lineHeight:"1.8", overflowX:"auto" }}>
                      <div style={{ color:"var(--cyan)", marginBottom:"4px" }}>// Execute without installing (npx CLI tool)</div>
                      <div style={{ color:"#f8fafc", marginBottom:"10px" }}>npx quantumshield-proxy</div>
                      <div style={{ color:"#22c55e", marginBottom:"4px" }}>// Run with custom port and target app flags</div>
                      <div style={{ color:"#f8fafc" }}>npx quantumshield-proxy \</div>
                      <div style={{ color:"#f8fafc", paddingLeft:"12px" }}>--upstream http://localhost:3001 --port 8443</div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div style={{ display:"flex", alignItems:"center", gap:"8px", marginBottom:"8px" }}>
                      <p style={{ fontSize:"12px", color:"var(--text-secondary)", margin:0 }}>Cloudflare-Style Managed PQC Edge SaaS Gateway:</p>
                      <span style={{ fontSize:"10px", padding:"2px 8px", borderRadius:"4px", background:"rgba(234,179,8,0.15)", color:"#eab308", border:"1px solid rgba(234,179,8,0.3)", fontWeight:800 }}>
                        SOON (v2.0)
                      </span>
                    </div>
                    <div style={{ fontFamily:"monospace", fontSize:"11.5px", background:"rgba(0,0,0,0.5)", borderRadius:"10px", padding:"14px 16px", border:"1px solid rgba(234,179,8,0.3)", lineHeight:"1.8", overflowX:"auto" }}>
                      <div style={{ color:"#eab308", marginBottom:"4px" }}>// Point your domain DNS CNAME to QuantumShield Cloud Edge</div>
                      <div style={{ color:"#f8fafc", marginBottom:"8px" }}>checkout.myshop.com CNAME proxy.quantumshield.io</div>
                      <div style={{ color:"var(--text-muted)", fontSize:"11px" }}>Zero infrastructure to run — Managed ML-KEM-768 edge routing, automatic SSL &amp; DDoS protection.</div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="glass" style={{ padding:"28px", display:"flex", flexDirection:"column", justifyContent:"center", alignItems:"center", textAlign:"center" }}>
              <FileText size={36} color="var(--cyan)" style={{ marginBottom:"14px", opacity:0.9 }} />
              <h3 style={{ fontSize:"18px", fontWeight:700, marginBottom:"8px" }}>Export Compliance Report</h3>
              <p style={{ fontSize:"13px", color:"var(--text-secondary)", marginBottom:"24px", maxWidth:"340px", lineHeight:"1.6" }}>
                Generate official PDF audit report: vulnerability assessment, replacement rationale, and implementation timeline.
              </p>
              <button onClick={handleDownloadPDF} disabled={downloading || loading} suppressHydrationWarning className="btn-primary" style={{ width:"100%", justifyContent:"center", padding:"14px 24px", fontSize:"14px" }}>
                {downloading ? <><Loader2 size={16} style={{ animation:"spin 0.7s linear infinite" }} /> Generating PDF...</> : <><Download size={16} /> Download PDF Audit Report</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Main Page ──────────────────────────────────────────────────────────── */
function MigrationHubContent() {
  const [activeTab, setActiveTab] = useState<Tab>("vault");

  const tabs = [
    { id:"vault" as Tab,  label:"Harvest Vault",   icon:<Database size={16} />, description:"Intercepted transactions" },
    { id:"proxy" as Tab,  label:"Proxy Control",   icon:<Power size={16} />,    description:"RSA ↔ Kyber-768 toggle" },
    { id:"audit" as Tab,  label:"Algorithm Audit", icon:<Shield size={16} />,   description:"Crypto scan & migration" },
  ];

  return (
    <div style={{ maxWidth:"1280px", margin:"0 auto", padding:"48px 24px 60px" }}>
      <div style={{ marginBottom:"36px" }}>
        <div className="badge badge-cyan" style={{ marginBottom:"16px" }}>
          <span style={{display:"inline-flex",alignItems:"center",gap:"6px"}}><Zap size={12} /><span>QuantumShield Migration &amp; Control Hub</span></span>
        </div>
        <h1 style={{ fontSize:"clamp(28px, 4vw, 44px)", marginBottom:"12px" }}>Migration Control Center</h1>
        <p style={{ color:"var(--text-secondary)", fontSize:"16px", maxWidth:"680px", lineHeight:"1.6" }}>
          Monitor intercepted transactions, toggle live PQC protection, and audit legacy cryptographic algorithms.
        </p>
      </div>

      {/* Tab bar */}
      <div style={{ display:"flex", gap:"8px", marginBottom:"32px", flexWrap:"wrap" }}>
        {tabs.map((tab) => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            style={{ display:"flex", alignItems:"center", gap:"10px", padding:"12px 20px", borderRadius:"12px", cursor:"pointer",
              fontWeight: activeTab === tab.id ? 700 : 500, fontSize:"14px", transition:"all 0.2s",
              border:`1px solid ${activeTab === tab.id ? "var(--cyan)" : "var(--border)"}`,
              background: activeTab === tab.id ? "var(--cyan-glow)" : "rgba(255,255,255,0.02)",
              color: activeTab === tab.id ? "var(--cyan)" : "var(--text-secondary)" }}>
            {tab.icon}
            <span>{tab.label}</span>
            <span style={{ fontSize:"11px", opacity:0.7, color: activeTab === tab.id ? "var(--cyan)" : "var(--text-muted)" }}>{tab.description}</span>
          </button>
        ))}
      </div>

      {activeTab === "vault" && <HarvestVaultTab />}
      {activeTab === "proxy" && <ProxyControlTab />}
      {activeTab === "audit" && (
        <Suspense fallback={<div style={{ color:"#fff", padding:"48px" }}>Loading audit...</div>}>
          <AlgorithmAuditTab />
        </Suspense>
      )}
    </div>
  );
}

export default function MigrationHubPage() {
  return (
    <div style={{ minHeight:"100vh", background:"var(--bg-base)" }}>
      <Navbar />
      <Suspense fallback={<div style={{ color:"#fff", padding:"48px", textAlign:"center" }}>Loading Migration Hub...</div>}>
        <MigrationHubContent />
      </Suspense>
    </div>
  );
}
