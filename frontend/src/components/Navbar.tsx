"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Pill from "@/components/Pill";

const navItems = [
  { href: "/gateway", label: "Gateway" },
  { href: "/attack", label: "Attack" },
  { href: "/benchmark", label: "Benchmarks" },
  { href: "/migrate", label: "Migration" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);

  // The bar settles into a denser, narrower form once the page moves under it.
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

  // The phone checkout is a single screen with no way out to the rest of the site.
  if (pathname.startsWith("/pay/")) return null;


  return (
    <header className="nav-wrap" data-scrolled={scrolled || undefined} data-hidden={hidden || undefined}>
      <nav className="nav" aria-label="Main">
        <Link href="/" className="brand">
          QuantumShield
        </Link>
        <div className="nav-links">
          <Pill />
          <Pill hover items="a" />
          <ul>
            {navItems.map((item) => (
              <li key={item.href}>
                <Link href={item.href} aria-current={pathname === item.href ? "page" : undefined}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </header>
  );
}
