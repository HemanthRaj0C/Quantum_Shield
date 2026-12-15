"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle } from "lucide-react";
import { Suspense, useEffect, useState } from "react";

function SuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order_id");
  const txHash = searchParams.get("tx_hash");
  const [order, setOrder] = useState<{ amount: number; product: string; decrypted_here: boolean } | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    fetch(`/api/pay?order=${encodeURIComponent(orderId ?? "")}`)
      .then(async (res) => (res.ok ? setOrder(await res.json()) : setMissing(true)))
      .catch(() => setMissing(true));
  }, [orderId]);

  if (!order && !missing) {
    return <p className="shop muted">Loading receipt</p>;
  }
  if (!order) {
    return (
      <main className="shop stack" style={{ alignItems: "center" }}>
        <p>There is no order to show.</p>
        <Link href="/" className="btn">Return to the store</Link>
      </main>
    );
  }

  const { amount, product, decrypted_here: decryptedHere } = order;
  const total = `₹${amount.toLocaleString("en-IN")}`;

  return (
    <main className="shop" style={{ maxWidth: 560 }}>
      <div className="card stack reveal" style={{ textAlign: "center" }}>
        <CheckCircle size={52} strokeWidth={1.5} style={{ margin: "0 auto", color: "#48dc9c" }} />
        <h1>Payment Successful</h1>
        <p className="muted">{total} received for your order.</p>
        <dl style={{ margin: 0, textAlign: "left" }}>
          {[["Order Reference", `#${orderId}`], ["Item Purchased", product], ["Amount Paid", total]].map(([k, v]) => (
            <div key={k} className="row between" style={{ flexWrap: "nowrap", padding: "10px 0", borderTop: "1px solid var(--line)" }}>
              <dt className="muted small" style={{ whiteSpace: "nowrap" }}>{k}</dt>
              <dd style={{ margin: 0, textAlign: "right" }}>{v}</dd>
            </div>
          ))}
        </dl>
        <div style={{ textAlign: "left", background: "var(--surface-2)", borderRadius: 10, padding: 14 }}>
          <p className="small">{decryptedHere ? "Decrypted by the shop with demo RSA (breakable)" : "Arrived already decrypted by the proxy (ML-KEM-768 mode)"}</p>
          <p className="muted" style={{ fontFamily: "ui-monospace, monospace", fontSize: 11, wordBreak: "break-all", marginTop: 4 }}>{txHash}</p>
        </div>
        <Link href="/" className="btn">Return to the store</Link>
      </div>
    </main>
  );
}

export default function ShopEasySuccessPage() {
  return (
    <Suspense fallback={<p className="shop muted">Loading receipt</p>}>
      <SuccessContent />
    </Suspense>
  );
}
