"use client";

import Pill from "@/components/Pill";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Laptop, Loader2, Smartphone } from "lucide-react";
import PaymentForm from "@/components/PaymentForm";
import AttackReport from "@/components/AttackReport";
import { getJson, postJson } from "@/lib/client";
import { seal, type Mode, type PublicKey } from "@/lib/envelope";
import { MODE_INFO, type AttackResult, type Receipt } from "@/lib/types";

const MODES = Object.keys(MODE_INFO) as Mode[];

/** The packet exactly as it crossed the network, and a real attack on it. */
function Attacker({ receipt }: { receipt: Receipt }) {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<AttackResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setRunning(true);
    setError(null);
    try {
      setResult(await postJson<AttackResult>("/api/attack", { envelope: receipt.wire }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "The attack could not run.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <>
      <section className="card">
        <h3>2. On the wire</h3>
        <p className="muted small" style={{ margin: "6px 0 12px" }}>Captured: {receipt.wire_bytes} bytes. This is all an eavesdropper gets.</p>
        <details>
          <summary>Show the bytes</summary>
          <pre className="inset mono" style={{ maxHeight: 220, overflow: "auto", whiteSpace: "pre-wrap" }}>
            {JSON.stringify(receipt.wire)}
          </pre>
        </details>
      </section>
      <section className="card stack">
        <h3>3. The attacker</h3>
        <button className="btn wide" onClick={run} disabled={running}>
          {running ? <><Loader2 size={16} className="spin" /> Running the attack</> : "Run the attack on these bytes"}
        </button>
        {error && <p className="error">{error}</p>}
        {result && <AttackReport result={result} />}
      </section>
    </>
  );
}

export default function GatewayPage() {
  const [tab, setTab] = useState<"laptop" | "phone">("laptop");
  const [mode, setMode] = useState<Mode>("classical");
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<(Receipt & { seal_ms?: number; round_trip_ms?: number }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [payUrl, setPayUrl] = useState<string | null>(null);

  useEffect(() => {
    async function startSession() {
      try {
        const session = await postJson<{ session_id: string }>("/api/session/create", {});
        const { hostname, host, port, protocol } = window.location;
        let target = host;
        if (hostname === "localhost" || hostname === "127.0.0.1") {
          const { local_ip } = await getJson<{ local_ip: string }>("/api/system/ip");
          target = port ? `${local_ip}:${port}` : local_ip;
        }
        setSessionId(session.session_id);
        setPayUrl(`${protocol}//${target}/pay/${session.session_id}`);
      } catch {
        setError("Could not start a phone session. Is the Flask backend running on port 5000?");
      }
    }
    startSession();
  }, []);

  // While the phone tab is open, show each new payment from the phone.
  useEffect(() => {
    if (tab !== "phone" || !sessionId) return;
    const timer = setInterval(async () => {
      try {
        const data = await getJson<{ transactions: Receipt[] }>(`/api/session/${sessionId}/live`);
        const latest = data.transactions.at(-1);
        if (latest) setReceipt((old) => (old?.session_tx_id === latest.session_tx_id ? old : latest));
      } catch {
        /* the next poll tries again */
      }
    }, 1500);
    return () => clearInterval(timer);
  }, [tab, sessionId]);

  async function chooseMode(next: Mode) {
    setMode(next);
    setReceipt(null);
    if (sessionId) {
      await postJson(`/api/session/${sessionId}/mode`, { mode: next }).catch(() => setError("The phone session expired. Reload this page."));
    }
  }

  async function payFromLaptop(payment: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    setReceipt(null);
    try {
      const key = await getJson<PublicKey>(`/api/channel/key?mode=${mode}`);
      const t0 = performance.now();
      const envelope = seal(payment, key);
      const t1 = performance.now();
      const answer = await postJson<Receipt>("/api/gateway/pay", { envelope });
      setReceipt({ ...answer, seal_ms: t1 - t0, round_trip_ms: performance.now() - t1 });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <main className="page">
        <header className="page-head">
          <h1>Make a payment. Watch it get attacked.</h1>
          <p>Your browser or phone encrypts a synthetic payment, the receiver decrypts it, and the attacker works on the captured bytes.</p>
        </header>

        <div className="row between" style={{ marginBottom: 20 }}>
          <div className="segmented">
            <Pill />
            {([["laptop", "Pay from this laptop", Laptop], ["phone", "Pay from a phone", Smartphone]] as const).map(([id, label, Icon]) => (
              <button key={id} aria-pressed={tab === id} onClick={() => { setTab(id); setReceipt(null); }}>
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>
          <div className="segmented" aria-label="Protection">
            <Pill />
            {MODES.map((m) => (
              <button key={m} aria-pressed={mode === m} onClick={() => chooseMode(m)}>
                {MODE_INFO[m].label}
              </button>
            ))}
          </div>
        </div>

        <div className="split">
          <section className="card stack">
            <div>
              <h3>1. You pay</h3>
              <p className="muted small" style={{ marginTop: 6 }}>{MODE_INFO[mode].desc}</p>
            </div>

            {tab === "laptop" ? (
              <PaymentForm busy={busy} onPay={payFromLaptop} />
            ) : (
              <div className="center">
                {payUrl ? (
                  <>
                    {/* Dark modules on white with a quiet margin, so phone cameras can read it. */}
                    <div style={{ display: "inline-block", background: "#fff", padding: 16, borderRadius: 14 }}>
                      <QRCodeSVG value={payUrl} size={200} />
                    </div>
                    <p className="faint" style={{ marginTop: 12, overflowWrap: "anywhere" }}>
                      Scan with a phone on the same Wi-Fi, or open {payUrl}
                    </p>
                  </>
                ) : <p className="muted">Preparing the QR code</p>}
              </div>
            )}

            {receipt && (
              <div className="inset small reveal">
                <strong className="green">Receiver accepted {receipt.order_id} for ₹{receipt.amount.toLocaleString("en-IN")}</strong>
                <p className="muted">
                  {receipt.seal_ms !== undefined && `Encrypted in this browser in ${receipt.seal_ms.toFixed(1)} ms. `}
                  Decrypted in {receipt.decrypt_ms} ms.
                  {receipt.round_trip_ms !== undefined && ` Round trip ${receipt.round_trip_ms.toFixed(0)} ms.`}
                </p>
              </div>
            )}
          </section>

          <div className="stack">
            {error && <p className="error">{error}</p>}
            {receipt ? (
              <Attacker key={receipt.order_id} receipt={receipt} />
            ) : (
              <div className="card empty">
                {tab === "laptop" ? "Send a payment to capture it here." : "Waiting for a payment from the phone."}
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
