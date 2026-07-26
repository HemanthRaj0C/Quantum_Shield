"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Shield, Menu, X } from "lucide-react";
import { useState } from "react";

const navItems = [
  { href: "/",          label: "Home" },
  { href: "/gateway",   label: "Payment Gateway" },
  { href: "/live",      label: "Live QR Demo" },
  { href: "/attack",    label: "Attack Simulator" },
  { href: "/benchmark", label: "Benchmark" },
  { href: "/scanner",   label: "Scanner" },
  { href: "/migrate",   label: "Migration" },
];


export default function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <nav
      style={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        background: "rgba(2, 8, 23, 0.85)",
        backdropFilter: "blur(16px)",
        borderBottom: "1px solid rgba(6, 182, 212, 0.12)",
      }}
    >
      <div
        style={{
          maxWidth: "1280px",
          margin: "0 auto",
          padding: "0 24px",
          height: "64px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {/* Logo */}
        <Link
          href="/"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            textDecoration: "none",
          }}
        >
          <div
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "10px",
              background: "linear-gradient(135deg, #06b6d4, #0891b2)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 0 16px rgba(6,182,212,0.4)",
            }}
          >
            <Shield size={20} color="#020817" strokeWidth={2.5} />
          </div>
          <span
            style={{
              fontWeight: 700,
              fontSize: "18px",
              letterSpacing: "-0.02em",
              color: "#f1f5f9",
            }}
          >
            Quantum<span style={{ color: "#06b6d4" }}>Shield</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "4px",
          }}
          className="desktop-nav"
        >
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-link${active ? " active" : ""}`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* Status badge */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "6px 14px",
            borderRadius: "9999px",
            background: "rgba(34, 197, 94, 0.08)",
            border: "1px solid rgba(34, 197, 94, 0.2)",
          }}
          className="status-badge"
        >
          <span className="pulse-dot green" />
          <span style={{ fontSize: "12px", color: "#22c55e", fontWeight: 600 }}>
            FIPS 203 Active
          </span>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .desktop-nav { display: none !important; }
          .status-badge { display: none !important; }
        }
      `}</style>
    </nav>
  );
}
