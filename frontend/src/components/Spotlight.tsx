"use client";

import { useEffect } from "react";

/** Tells a glowing card under the pointer where the pointer is, so CSS can light it there. */
export default function Spotlight() {
  useEffect(() => {
    let lit: HTMLElement | null = null;
    function move(e: PointerEvent) {
      const card = (e.target as Element).closest?.<HTMLElement>("[data-glow]") ?? null;
      if (lit && lit !== card) {
        lit.style.removeProperty("--mx");
        lit.style.removeProperty("--my");
      }
      lit = card;
      if (!card) return;
      const box = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - box.left}px`);
      card.style.setProperty("--my", `${e.clientY - box.top}px`);
    }
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);
  return null;
}
