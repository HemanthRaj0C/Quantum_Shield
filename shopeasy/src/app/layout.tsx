import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ShopEasy Merchant Store — E-Commerce Checkout",
  description: "ShopEasy official e-commerce merchant store.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <header style={{ background: "#ffffff", borderBottom: "1px solid #e2e8f0", padding: "16px 24px" }}>
          <div style={{ maxWidth: "1200px", margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div style={{ width: "32px", height: "32px", borderRadius: "8px", background: "#4f46e5", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: "18px" }}>
                S
              </div>
              <span style={{ fontSize: "20px", fontWeight: 800, color: "#0f172a", letterSpacing: "-0.02em" }}>
                ShopEasy <span style={{ fontSize: "12px", background: "#e0e7ff", color: "#4338ca", padding: "2px 8px", borderRadius: "6px", marginLeft: "6px", fontWeight: 700 }}>Merchant Store</span>
              </span>
            </div>
            <div style={{ fontSize: "13px", color: "#64748b", fontWeight: 600 }}>
              Order Ref: <span style={{ color: "#0f172a", fontWeight: 700 }}>#SE-88219</span>
            </div>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
