import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import Header from "@/components/Header";
import Spotlight from "@/components/Spotlight";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "ShopEasy",
  description: "ShopEasy, a demo electronics store.",
};

export const viewport: Viewport = { themeColor: "#08080c", colorScheme: "dark" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={geist.variable} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <Header />
        {children}
        <Spotlight />
      </body>
    </html>
  );
}
