"use client";

import Pill from "@/components/Pill";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, RefreshCw } from "lucide-react";
import { proxyUrl } from "@/lib/client";
import type { VaultRecord } from "@/lib/types";

/* ─── Types ──────────────────────────────────────────────────────────────── */
interface ScanResult {
  algorithm: string;
  risk_level: "HIGH" | "MEDIUM" | "LOW" | "UNKNOWN";
  risk_color: "red" | "orange" | "green" | "grey";
  reason: string;
  recommended_replacement: string;
  action_required: boolean;
}
interface MigrationStep { step: number; title: string; description: string; }
interface MigrationResponse { current_algorithm: string; scan_result: ScanResult; steps: MigrationStep[]; generated_at: string; }
interface ProxyStatus { service: string; port: number; mode: string; pqc_active: boolean; harvested_count: number; active_since: string; }

const ALGORITHMS = ["RSA-2048","RSA-4096","ECDSA-P256","ECDH-P256","AES-128","AES-256","SHA-1","ML-KEM-768"];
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
      const res = await fetch(`${proxyUrl()}/api/proxy/vault`);
      if (res.ok) { const data = await res.json(); setVault(data.vault || []); }
    } catch { /* proxy may be starting */ }
    finally { setLoading(false); }
  }

  async function clearVault() {
    setClearing(true);
    try { await fetch(`${proxyUrl()}/api/proxy/vault/clear`, { method: "POST" }); setVault([]); }
    catch { /* ignore */ }
    finally { setClearing(false); }
  }

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchVault(); }, []);

  return (
    <section className="stack">
      <div className="row between">
        <p className="muted" style={{ maxWidth: 520 }}>Every payment through the proxy on port 8443, exactly as it crossed the network.</p>
        <div className="row">
          <button className="link-btn" onClick={fetchVault} disabled={loading}><RefreshCw size={14} className={loading ? "spin" : ""} /> Refresh</button>
          <button className="btn secondary" onClick={clearVault} disabled={clearing || vault.length === 0}>Clear Vault</button>
        </div>
      </div>

      {loading ? (
        <div className="card empty">Connecting to the proxy</div>
      ) : vault.length === 0 ? (
        <div className="card empty">No transactions captured yet. Complete a payment in ShopEasy (port 3001) to see it here.</div>
      ) : (
        vault.map((tx) => {
          const isExposed = tx.status === "EXPOSED";
          const isOpen = expanded === tx.id;
          return (
            <article key={tx.id} className="card lift reveal" style={{ padding: "16px 20px" }}>
              <button onClick={() => setExpanded(isOpen ? null : tx.id)} aria-expanded={isOpen} className="row between"
                style={{ width: "100%", background: "none", border: 0, padding: 0, color: "inherit", font: "inherit", textAlign: "left", cursor: "pointer" }}>
                <span>
                  <strong>{tx.id}</strong> <span className={isExposed ? "red" : "green"}>{isExposed ? "Exposed" : "Protected"}</span>
                  <span className="faint" style={{ display: "block" }}>
                    {tx.timestamp}, {tx.wire_bytes} bytes captured, {tx.delivered ? "accepted by the shop" : "not delivered"}
                  </span>
                </span>
                <span className="faint">{tx.mode}</span>
              </button>

              {isOpen && (
                <dl className="kv" style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--line)" }}>
                  <dt>Transaction hash</dt>
                  <dd>{tx.tx_hash}</dd>
                  <dt>Key wrapping</dt>
                  <dd>{tx.wire.rsa ? `Toy RSA, N=${tx.wire.rsa.n}, e=${tx.wire.rsa.e}` : `ML-KEM-768, ${(tx.wire.kem?.ct.length ?? 0) / 2}-byte ciphertext`}</dd>
                  <dt>Ciphertext, first 64 bytes</dt>
                  <dd>{tx.wire.ciphertext.slice(0, 128)}</dd>
                </dl>
              )}
            </article>
          );
        })
      )}
    </section>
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
      const res = await fetch(`${proxyUrl()}/api/proxy/status`);
      if (res.ok) setStatus(await res.json());
      else setStatus(null);
    } catch { setStatus(null); }
    finally { setLoading(false); }
  }

  async function toggleMode(newMode: "RSA_ONLY" | "KYBER_PQC") {
    setToggling(true);
    try {
      const res = await fetch(`${proxyUrl()}/api/proxy/activate`, {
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

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchStatus(); }, []);

  const isKyber = status?.pqc_active;

  return (
    <section className="stack">
      {loading ? (
        <div className="card empty">Connecting to the proxy on port 8443</div>
      ) : !status ? (
        <div className="card empty stack" style={{ alignItems: "center" }}>
          <h3>Proxy not reachable</h3>
          <p>Start <code>python proxy_server.py</code> in the backend folder.</p>
          <button className="btn secondary" onClick={fetchStatus}>Retry</button>
        </div>
      ) : (
        <div className="card stack">
          <div>
            <h2 className={isKyber ? "green" : "red"}>{isKyber ? "Quantum-safe mode" : "Vulnerable mode"}</h2>
            <p className="muted" style={{ marginTop: 8 }}>
              {isKyber ? "The proxy wraps every transaction in an ML-KEM-768 envelope." : "Toy-RSA payments are forwarded unchanged, so what is captured can be broken with Shor's."}
            </p>
          </div>
          <div className="segmented fill" style={{ maxWidth: 360 }}>
            <Pill />
            {[
              { mode: "RSA_ONLY" as const, label: "Toy RSA Only", active: !isKyber },
              { mode: "KYBER_PQC" as const, label: "ML-KEM-768", active: Boolean(isKyber) },
            ].map(({ mode, label, active }) => (
              <button key={mode} aria-pressed={active} disabled={toggling || active} onClick={() => toggleMode(mode)}>{label}</button>
            ))}
          </div>
          <p className="faint">
            {status.service} on port {status.port}. {status.harvested_count} transactions harvested. Active since {status.active_since}.
          </p>
          {lastAction && <p className="faint">{lastAction}</p>}
        </div>
      )}
    </section>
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
  const [codeLang, setCodeLang]         = useState<"pip" | "npx" | "cloud">("pip");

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

  // eslint-disable-next-line react-hooks/set-state-in-effect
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

  const RISK = {
    HIGH: ["High quantum risk", "red"], MEDIUM: ["Medium risk", "orange"],
    LOW: ["Low risk", "green"], UNKNOWN: ["Unknown: review by hand", "muted"],
  } as const;
  const commands = {
    pip: ["Python proxy, run from this repository", "pip install ./backend\n\nquantumshield-proxy \\\n  --upstream http://localhost:3001 \\\n  --port 8443 --mode KYBER_PQC"],
    npx: ["Node.js proxy, run from this repository (pure JS ML-KEM-768)", "cd npm-proxy && npm install\n\nnode bin/cli.js \\\n  --upstream http://localhost:3001 --port 8443"],
    cloud: ["Idea for later, a hosted gateway. NOT BUILT: this domain and service do not exist.", "checkout.myshop.com CNAME proxy.quantumshield.io"],
  };

  return (
    <section className="stack">
      <div className="card stack">
        <div className="segmented chips">
          <Pill />
          {ALGORITHMS.map((algo) => {
            const active = selectedAlgo === algo && !customAlgo;
            return (
              <button key={algo} type="button" aria-pressed={active}
                onClick={() => { setSelectedAlgo(algo); setCustomAlgo(""); auditAndMigrate(algo); }}>
                {algo}
              </button>
            );
          })}
        </div>
        <div className="row">
          <input className="input" type="text" aria-label="Another algorithm" placeholder="Another, such as RSA-1024" value={customAlgo}
            onChange={(e) => setCustomAlgo(e.target.value)} onKeyDown={(e) => e.key === "Enter" && auditAndMigrate(customAlgo)} style={{ flex: 1, minWidth: 220 }} />
          {customAlgo && <button className="btn secondary" onClick={() => auditAndMigrate(customAlgo)}>Audit</button>}
        </div>
      </div>

      {loading && <div className="card empty">Checking the algorithm</div>}
      {error && <p className="error">{error}</p>}

      {plan && !loading && (
        <>
          <div className="card">
            <p className={`small ${RISK[plan.scan_result.risk_level][1]}`} style={{ fontWeight: 600 }}>{RISK[plan.scan_result.risk_level][0]}</p>
            <h2 style={{ margin: "4px 0 10px" }}>{plan.current_algorithm}</h2>
            <p className="muted" style={{ maxWidth: 680 }}>{plan.scan_result.reason}</p>
            <dl className="kv" style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid var(--line)" }}>
              <dt>NIST Recommended Replacement</dt>
              <dd>{plan.scan_result.recommended_replacement}</dd>
            </dl>
          </div>

          <div className="card">
            <h3 style={{ marginBottom: 6 }}>Migration plan</h3>
            <ol className="steps">
              {plan.steps.map((st) => (
                <li key={st.step}>
                  <span className="n">{st.step}</span>
                  <div>
                    <p style={{ fontWeight: 600 }}>Step {st.step}: {st.title}</p>
                    <p className="muted small">{st.description}</p>
                  </div>
                </li>
              ))}
            </ol>
            <button className="btn" style={{ marginTop: 12 }} onClick={handleDownloadPDF} disabled={downloading}>
              {downloading ? <><Loader2 size={15} className="spin" /> Generating PDF</> : "Download PDF Audit Report"}
            </button>
          </div>

          <div className="card stack">
            <h3>Run the proxy</h3>
            <div className="segmented" style={{ alignSelf: "flex-start" }}>
              <Pill />
              {(["pip", "npx", "cloud"] as const).map((lang) => (
                <button key={lang} aria-pressed={codeLang === lang} onClick={() => setCodeLang(lang)}>
                  {lang === "pip" ? "pip (local)" : lang === "npx" ? "npm (local)" : "Cloud Edge"}
                </button>
              ))}
            </div>
            <p className={codeLang === "cloud" ? "small orange" : "small muted"}>{commands[codeLang][0]}</p>
            <pre className="inset mono" style={{ whiteSpace: "pre-wrap" }}>{commands[codeLang][1]}</pre>
          </div>
        </>
      )}
    </section>
  );
}

/* ─── Main Page ──────────────────────────────────────────────────────────── */
function MigrationHubContent() {
  const [activeTab, setActiveTab] = useState<Tab>("vault");

  const tabs: [Tab, string][] = [["vault", "Harvest Vault"], ["proxy", "Proxy Control"], ["audit", "Algorithm Audit"]];

  return (
    <main className="page" style={{ maxWidth: 860 }}>
      <header className="page-head">
        <h1>Migration</h1>
        <p>See what was captured, switch the proxy to post-quantum, and check what else needs to change.</p>
      </header>

      <div className="segmented" style={{ marginBottom: 24 }}>
        <Pill />
        {tabs.map(([id, label]) => (
          <button key={id} aria-pressed={activeTab === id} onClick={() => setActiveTab(id)}>{label}</button>
        ))}
      </div>

      {activeTab === "vault" && <div className="reveal"><HarvestVaultTab /></div>}
      {activeTab === "proxy" && <div className="reveal"><ProxyControlTab /></div>}
      {activeTab === "audit" && (
        <div className="reveal">
          <Suspense fallback={<p className="faint">Loading</p>}>
            <AlgorithmAuditTab />
          </Suspense>
        </div>
      )}
    </main>
  );
}

export default function MigrationHubPage() {
  return (
    <>
      <Suspense fallback={<main className="page"><p className="faint">Loading</p></main>}>
        <MigrationHubContent />
      </Suspense>
    </>
  );
}
