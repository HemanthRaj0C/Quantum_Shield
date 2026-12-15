"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * The highlight that glides between options. Drop it inside a positioned container.
 * By default it rests under the child marked aria-pressed="true" or aria-current="page".
 * With `hover` it follows the pointer from item to item and fades away when the pointer leaves.
 */
export default function Pill({ hover = false, items = "a, button, [data-item]" }: { hover?: boolean; items?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const pill = ref.current!;
    const box = pill.parentElement!;
    let frame = 0;
    let shown = false;

    function put(el: HTMLElement) {
      // The first appearance jumps into place; every move after that glides.
      if (!shown) delete pill.dataset.ready;
      pill.style.opacity = "1";
      pill.style.width = `${el.offsetWidth}px`;
      pill.style.height = `${el.offsetHeight}px`;
      pill.style.transform = `translate(${el.offsetLeft}px, ${el.offsetTop}px)`;
      if (!("ready" in pill.dataset)) {
        void pill.offsetWidth;
        frame = requestAnimationFrame(() => { pill.dataset.ready = ""; });
      }
      shown = true;
    }
    function hide() { pill.style.opacity = "0"; shown = false; }

    if (hover) {
      const over = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        const el = (e.target as Element).closest<HTMLElement>(items);
        if (el && box.contains(el)) put(el);
      };
      box.addEventListener("pointerover", over);
      box.addEventListener("pointerleave", hide);
      return () => { cancelAnimationFrame(frame); box.removeEventListener("pointerover", over); box.removeEventListener("pointerleave", hide); };
    }

    function place() {
      const on = box.querySelector<HTMLElement>('[aria-pressed="true"], [aria-current="page"]');
      if (on) put(on); else hide();
    }
    place();
    const changes = new MutationObserver(place);
    changes.observe(box, { subtree: true, attributes: true, attributeFilter: ["aria-pressed", "aria-current"] });
    const sizes = new ResizeObserver(place);
    sizes.observe(box);
    for (const child of box.children) sizes.observe(child);
    return () => { cancelAnimationFrame(frame); changes.disconnect(); sizes.disconnect(); };
  }, [hover, items]);

  return <span ref={ref} className={hover ? "pill hover" : "pill"} aria-hidden />;
}
