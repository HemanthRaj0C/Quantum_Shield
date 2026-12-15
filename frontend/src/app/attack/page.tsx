"use client";

import Pill from "@/components/Pill";
import { useEffect, useState } from "react";
import AttackReport from "@/components/AttackReport";
import { Loader2, RefreshCw } from "lucide-react";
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

  return (
    <>
      <main className="page" style={{ maxWidth: 820 }}>
        <header className="page-head">
          <h1>Attack a captured payment</h1>
          <p>The attacker sees only the bytes that crossed the network. Shor&apos;s algorithm runs on a quantum simulator.</p>
        </header>

        <section className="card stack">
          <div className="segmented" style={{ alignSelf: "flex-start" }}>
            <Pill />
            {([["vault", "Captured by the proxy"], ["paste", "Paste Wireshark hex"]] as const).map(([id, label]) => (
              <button key={id} aria-pressed={source === id} onClick={() => { setSource(id); setResult(null); setError(null); }}>
                {label}
              </button>
            ))}
          </div>

          {source === "vault" ? (
            <div className="row">
              <select className="input" aria-label="Captured payment" value={selected} onChange={(e) => { setSelected(e.target.value); setResult(null); }} style={{ flex: 1, minWidth: 220 }}>
                {vault.length === 0 && <option value="">No captured payments yet</option>}
                {vault.map((r) => (
                  <option key={r.id} value={r.id}>{r.id}, {r.mode}, {r.wire_bytes} bytes, {r.timestamp}</option>
                ))}
              </select>
              <button className="link-btn" onClick={loadVault}><RefreshCw size={14} /> Refresh</button>
            </div>
          ) : (
            <textarea className="input" rows={5} value={hex} onChange={(e) => setHex(e.target.value)} aria-label="Captured bytes"
              placeholder="Right-click the TCP stream in Wireshark, show data as Raw, and paste it here" />
          )}
          {source === "vault" && vaultError && <p className="error">{vaultError}</p>}
          {source === "vault" && !vaultError && vault.length === 0 && (
            <p className="faint">Make a payment in the ShopEasy store (port 3001), then refresh.</p>
          )}

          <button className="btn" style={{ alignSelf: "flex-end" }} disabled={!ready || running} onClick={attack}>
            {running ? <><Loader2 size={16} className="spin" /> Running the simulator, a few seconds or more</> : "Run the attack"}
          </button>
        </section>

        {error && <p className="error" style={{ marginTop: 16 }}>{error}</p>}
        {result && (
          <section className="card" style={{ marginTop: 16 }}>
            <AttackReport key={JSON.stringify(result.circuit)} result={result} detailed />
          </section>
        )}

        <section style={{ marginTop: 56 }}>
          <h3>What this means for RSA-2048</h3>
          <p className="muted small" style={{ marginTop: 8, maxWidth: 640 }}>
            RSA-2048 has not been broken. Published estimates of the quantum computer needed: about 20 million noisy qubits for 8 hours
            (Gidney and Ekerå, 2019) and under 1 million qubits for under a week (Gidney, 2025). No such machine exists.
            NIST IR 8547 deprecates RSA-2048 after 2030 and disallows it after 2035.
          </p>
        </section>
      </main>
    </>
  );
}
