"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle, ShieldCheck, ArrowLeft } from "lucide-react";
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
    return <div style={{ padding: "40px", textAlign: "center" }}>Loading receipt...</div>;
  }
  if (!order) {
    return (
      <div style={{ padding: "60px", textAlign: "center" }}>
        <p style={{ marginBottom: "16px" }}>There is no order to show.</p>
        <Link href="/" className="btn-shopeasy">Return to the store</Link>
      </div>
    );
  }

  const { amount, product, decrypted_here: decryptedHere } = order;
  const isPqcSecured = !decryptedHere;

  return (
    <div className="shopeasy-container" style={{ maxWidth: "680px", marginTop: "40px" }}>
      <div className="shopeasy-card" style={{ padding: "40px", textAlign: "center" }}>
        
        {/* Success Icon */}
        <div style={{ width: "64px", height: "64px", borderRadius: "50%", background: "#dcfce7", color: "#16a34a", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
          <CheckCircle size={36} />
        </div>

        <h1 style={{ fontSize: "28px", fontWeight: 900, color: "#0f172a", marginBottom: "8px" }}>
          Payment Successful!
        </h1>
        <p style={{ color: "#64748b", fontSize: "15px", marginBottom: "28px" }}>
          Thank you for your order. Your payment of <strong>₹{amount.toLocaleString("en-IN")}</strong> has been received and verified.
        </p>

        {/* Receipt Box */}
        <div style={{ padding: "20px", borderRadius: "12px", background: "#f8fafc", border: "1px solid #e2e8f0", textAlign: "left", marginBottom: "24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px", paddingBottom: "12px", borderBottom: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>Order Reference</span>
            <span style={{ fontFamily: "monospace", fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>#{orderId}</span>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px" }}>
            <span style={{ fontSize: "13px", color: "#64748b" }}>Item Purchased:</span>
            <span style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{product}</span>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between"}}>
            <span style={{ fontSize: "13px", color: "#64748b" }}>Amount Paid:</span>
            <span style={{ fontSize: "14px", fontWeight: 800, color: "#4f46e5" }}>₹{amount.toLocaleString("en-IN")}</span>
          </div>

        </div>

        {/* PQC Verification Seal */}
        <div style={{ padding: "14px", borderRadius: "10px", background: isPqcSecured ? "#dcfce7" : "#e0e7ff", border: `1px solid ${isPqcSecured ? "#86efac" : "#a5b4fc"}`, marginBottom: "28px", display: "flex", alignItems: "center", gap: "10px" }}>
          <ShieldCheck size={20} color={isPqcSecured ? "#15803d" : "#4338ca"} />
          <div style={{ textAlign: "left" }}>
            <span style={{ fontSize: "12px", fontWeight: 800, color: isPqcSecured ? "#15803d" : "#4338ca", textTransform: "uppercase" }}>
              {isPqcSecured ? "Arrived already decrypted by the proxy (ML-KEM-768 mode)" : "Decrypted by the shop with demo RSA (breakable)"}
            </span>
            <p style={{ fontSize: "11px", color: "#475569", fontFamily: "monospace", wordBreak: "break-all", margin: "4px 0 0" }}>{txHash}</p>
          </div>
        </div>

        {/* Return Button */}
        <Link href="/" className="btn-shopeasy" style={{ width: "100%" }}>
          <ArrowLeft size={18} /> Return to Merchant Store
        </Link>

      </div>
    </div>
  );
}

export default function ShopEasySuccessPage() {
  return (
    <Suspense fallback={<div style={{ padding: "40px", textAlign: "center" }}>Loading receipt...</div>}>
      <SuccessContent />
    </Suspense>
  );
}
