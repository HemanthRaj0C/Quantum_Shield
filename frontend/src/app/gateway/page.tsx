"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Eye, Laptop, Loader2, Lock, Skull, Smartphone } from "lucide-react";
import Navbar from "@/components/Navbar";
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
    <div className="glass fade-up" style={{ padding: "24px", border: "1px solid rgba(239,68,68,0.3)" }}>
      <h3 style={{ display: "flex", gap: "10px", alignItems: "center", color: "#ef4444", fontSize: "16px", marginBottom: "12px" }}>
        <Skull size={18} /> Captured on the wire: {receipt.wire_bytes} bytes
      </h3>
      <pre className="hex-block" style={{ fontSize: "11px", maxHeight: "220px", overflow: "auto", whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
        {JSON.stringify(receipt.wire)}
      </pre>
      <button className="btn-primary" onClick={run} disabled={running} style={{ width: "100%", justifyContent: "center", margin: "14px 0" }}>
        {running ? <><Loader2 size={16} style={{ animation: "spin 0.7s linear infinite" }} /> Running the attack...</> : "Run the attack on these bytes"}
      </button>
      {error && <p style={{ color: "#ef4444", fontSize: "13px" }}>{error}</p>}
      {result && <AttackReport result={result} />}
    </div>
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
    <div style={{ minHeight: "100vh", background: "var(--bg-base)" }}>
      <Navbar />
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "48px 24px 60px" }}>
        <div className="badge badge-cyan" style={{ marginBottom: "16px" }}><Lock size={12} /> Encrypt, capture, attack</div>
        <h1 style={{ fontSize: "clamp(28px, 4vw, 44px)", marginBottom: "12px" }}>Payment gateway and interceptor</h1>
        <p style={{ color: "var(--text-secondary)", maxWidth: "700px" }}>
          Your browser or phone encrypts a synthetic payment, the receiver decrypts it, and the attacker works on the captured bytes.
        </p>

        <div style={{ display: "flex", gap: "10px", margin: "24px 0", flexWrap: "wrap" }}>
          {([["laptop", "Pay from this laptop", Laptop], ["phone", "Pay from a phone", Smartphone]] as const).map(([id, label, Icon]) => (
            <button key={id} className="btn-outline" onClick={() => { setTab(id); setReceipt(null); }}
              style={{ padding: "9px 16px", borderColor: tab === id ? "var(--cyan)" : "var(--border)" }}>
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: "24px", alignItems: "start" }}>
          <div className="glass" style={{ padding: "28px" }}>
            <p style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: "8px" }}>Protection</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
              {MODES.map((m) => (
                <button key={m} className="btn-outline" onClick={() => chooseMode(m)}
                  style={{ padding: "8px", justifyContent: "center", borderColor: mode === m ? MODE_INFO[m].color : "var(--border)", color: mode === m ? MODE_INFO[m].color : "var(--text-muted)" }}>
                  {MODE_INFO[m].label}
                </button>
              ))}
            </div>
            <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "8px 0 18px" }}>{MODE_INFO[mode].desc}</p>

            {tab === "laptop" ? (
              <PaymentForm busy={busy} onPay={payFromLaptop} />
            ) : (
              <div style={{ textAlign: "center" }}>
                {payUrl ? (
                  <>
                    <div style={{ display: "inline-block", background: "#fff", padding: "14px", borderRadius: "12px" }}>
                      <QRCodeSVG value={payUrl} size={200} />
                    </div>
                    <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "12px", wordBreak: "break-all" }}>
                      Scan with a phone on the same Wi-Fi, or open {payUrl}
                    </p>
                  </>
                ) : <p style={{ color: "var(--text-muted)" }}>Preparing the QR code...</p>}
              </div>
            )}

            {receipt && (
              <div style={{ marginTop: "18px", padding: "14px", borderRadius: "10px", border: "1px solid rgba(34,197,94,0.35)", background: "rgba(34,197,94,0.08)", fontSize: "12px", lineHeight: 1.8 }}>
                <strong style={{ color: "#22c55e" }}>Receiver accepted {receipt.order_id} for ₹{receipt.amount.toLocaleString("en-IN")}</strong>
                <div>Measured: {receipt.seal_ms !== undefined && `encrypt ${receipt.seal_ms.toFixed(1)} ms in this browser · `}decrypt {receipt.decrypt_ms} ms
                  {receipt.round_trip_ms !== undefined && ` · round trip ${receipt.round_trip_ms.toFixed(0)} ms`}</div>
              </div>
            )}
          </div>

          <div>
            {error && <p style={{ color: "#ef4444", fontSize: "14px", marginBottom: "12px" }}>{error}</p>}
            {receipt ? (
              <Attacker key={receipt.order_id} receipt={receipt} />
            ) : (
              <div className="glass" style={{ padding: "56px 32px", textAlign: "center", color: "var(--text-muted)" }}>
                <Eye size={40} style={{ margin: "0 auto 14px", opacity: 0.3 }} />
                <p>{tab === "laptop" ? "Send a payment to capture it here." : "Waiting for a payment from the phone."}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
