import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Navbar from "@/components/Navbar";
import Spotlight from "@/components/Spotlight";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist",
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
    "A live demonstration of ML-KEM-768 protecting UPI transactions from quantum computer attacks. Compare RSA-2048 vs ML-KEM-768 encryption, simulate Shor's Algorithm, and generate migration plans.",
  keywords: [
    "post-quantum cryptography",
    "ML-KEM",
    "RSA quantum attack",
    "Shor's algorithm",
    "UPI security",
    "NIST FIPS 203",
  ],
};

export const viewport: Viewport = { themeColor: "#08080c", colorScheme: "dark" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${geistMono.variable} h-full`}
    >
      <body className="min-h-full antialiased">
        <Navbar />
        {children}
        <Spotlight />
      </body>
    </html>
  );
}
