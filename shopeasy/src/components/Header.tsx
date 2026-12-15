"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 12);
      // Out of the way while reading down, back as soon as you scroll up.
      if (y > 120 && y > last + 2) setHidden(true);
      else if (y < last - 4 || y <= 120) setHidden(false);
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <header className="nav-wrap" data-scrolled={scrolled || undefined} data-hidden={hidden || undefined}>
      <nav className="nav" aria-label="Main">
        <Link href="/" className="wordmark">Shop<span>Easy</span></Link>
        <Link href="/#products" className="nav-link">Products</Link>
      </nav>
    </header>
  );
}
