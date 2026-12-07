import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "QuantumShield — Post-Quantum Cryptography for UPI Payments",
  description:
    "A live demonstration of CRYSTALS-Kyber-768 protecting UPI transactions from quantum computer attacks. Compare RSA-2048 vs Kyber-768 encryption, simulate Shor's Algorithm, and generate migration plans.",
  keywords: [
    "post-quantum cryptography",
    "CRYSTALS-Kyber",
    "RSA quantum attack",
    "Shor's algorithm",
    "UPI security",
    "NIST FIPS 203",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${geistMono.variable} h-full`}
    >
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}
