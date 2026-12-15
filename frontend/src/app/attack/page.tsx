"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import AttackReport from "@/components/AttackReport";
import { AlertTriangle, BarChart3, Clipboard, Cpu, Loader2, Radio, RefreshCw, Zap } from "lucide-react";
import { getJson, postJson, proxyUrl } from "@/lib/client";
import type { AttackResult, VaultRecord } from "@/lib/types";

export default function AttackPage() {
  const [source, setSource] = useState<"vault" | "paste">("vault");
  const [vault, setVault] = useState<VaultRecord[]>([]);
  const [selected, setSelected] = useState("");
  const [vaultError, setVaultError] = useState<string | null>(null);
  const [hex, setHex] = useState("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AttackResult | null>(null);

  async function loadVault() {
    try {
      const data = await getJson<{ vault: VaultRecord[] }>(`${proxyUrl()}/api/proxy/vault`);
      setVault(data.vault);
      setSelected(data.vault[0]?.id ?? "");
      setVaultError(null);
    } catch {
      setVault([]);
      setVaultError("The proxy on port 8443 is not reachable from this page. Start it, then refresh.");
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadVault();
  }, []);

  const record = vault.find((r) => r.id === selected);
  const ready = source === "vault" ? Boolean(record) : hex.trim().length > 0;

  async function attack() {
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      setResult(await postJson<AttackResult>("/api/attack", source === "vault" ? { envelope: record!.wire } : { hex }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "The attack could not run.");
    } finally {
      setRunning(false);
    }
  }

  const field: React.CSSProperties = { width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid var(--border)", background: "rgba(0,0,0,0.5)", color: "#fff", fontFamily: "monospace", fontSize: "12px" };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-base)" }}>
      <Navbar />
      <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "48px 24px 60px" }}>
        <div className="badge badge-cyan" style={{ marginBottom: "16px" }}><Zap size={12} /> Shor&apos;s algorithm on a quantum simulator</div>
        <h1 style={{ fontSize: "clamp(28px, 4vw, 44px)", marginBottom: "12px" }}>Attack a captured payment</h1>
        <p style={{ color: "var(--text-secondary)", maxWidth: "760px", lineHeight: 1.6 }}>
          The attacker sees only the bytes that crossed the network. Pick a payment captured by the proxy, or paste a hex stream from Wireshark.
        </p>

        <div style={{ marginTop: "28px", padding: "24px", borderRadius: "16px", background: "rgba(15,23,42,0.8)", border: "1px solid var(--border)" }}>
          <div style={{ display: "flex", gap: "10px", marginBottom: "16px" }}>
            {([["vault", "Captured by the proxy", Radio], ["paste", "Paste Wireshark hex", Clipboard]] as const).map(([id, label, Icon]) => (
              <button key={id} className="btn-outline" onClick={() => { setSource(id); setResult(null); setError(null); }}
                style={{ padding: "8px 14px", fontSize: "13px", borderColor: source === id ? "var(--cyan)" : "var(--border)" }}>
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>

          {source === "vault" ? (
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <select value={selected} onChange={(e) => { setSelected(e.target.value); setResult(null); }} style={{ ...field, flex: 1, minWidth: "260px" }}>
                {vault.length === 0 && <option value="">No captured payments yet</option>}
                {vault.map((r) => (
                  <option key={r.id} value={r.id}>{r.id} · {r.timestamp} · {r.mode} · {r.wire_bytes} bytes</option>
                ))}
              </select>
              <button className="btn-outline" onClick={loadVault} style={{ padding: "8px 14px", fontSize: "12px" }}><RefreshCw size={14} /> Refresh</button>
            </div>
          ) : (
            <textarea rows={4} value={hex} onChange={(e) => setHex(e.target.value)} style={{ ...field, resize: "vertical" }}
              placeholder="Right-click the TCP stream in Wireshark, show data as Raw, and paste it here" />
          )}
          {source === "vault" && vaultError && <p style={{ color: "#ef4444", fontSize: "13px", marginTop: "10px" }}>{vaultError}</p>}
          {source === "vault" && !vaultError && vault.length === 0 && (
            <p style={{ color: "var(--text-muted)", fontSize: "13px", marginTop: "10px" }}>Make a payment in the ShopEasy store (port 3001), then refresh.</p>
          )}

          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "18px" }}>
            <button className="btn-primary" disabled={!ready || running} onClick={attack} style={{ opacity: !ready || running ? 0.5 : 1 }}>
              {running ? <><Loader2 size={16} style={{ animation: "spin 0.7s linear infinite" }} /> Running the simulator, a few seconds or more...</> : <><Cpu size={16} /> Run the attack</>}
            </button>
          </div>
        </div>

        {error && (
          <div style={{ display: "flex", gap: "10px", padding: "14px 18px", borderRadius: "12px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.4)", color: "#ef4444", marginTop: "20px", fontSize: "14px" }}>
            <AlertTriangle size={16} /> {error}
          </div>
        )}
        {result && <div style={{ marginTop: "24px" }}><AttackReport key={JSON.stringify(result.circuit)} result={result} /></div>}

        <div style={{ marginTop: "40px", padding: "28px", borderRadius: "16px", background: "rgba(0,0,0,0.5)", border: "1px solid var(--border)" }}>
          <h3 style={{ display: "flex", gap: "10px", alignItems: "center", fontSize: "18px", color: "var(--cyan)", marginBottom: "12px" }}>
            <BarChart3 size={20} /> What this means for RSA-2048
          </h3>
          <p style={{ fontSize: "13px", lineHeight: 1.7, color: "var(--text-secondary)" }}>
            RSA-2048 has not been broken. Published estimates of the quantum computer needed: about 20 million noisy qubits for 8 hours
            (Gidney and Ekerå, 2019) and under 1 million qubits for under a week (Gidney, 2025). No such machine exists.
            NIST IR 8547 deprecates RSA-2048 after 2030 and disallows it after 2035.
          </p>
        </div>
      </div>
    </div>
  );
}
