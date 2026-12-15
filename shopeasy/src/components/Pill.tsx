"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * The highlight that glides between options. Drop it inside any container; it follows
 * whichever child is marked aria-pressed="true" or aria-current="page".
 */
export default function Pill() {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const pill = ref.current!;
    const box = pill.parentElement!;
    let frame = 0;

    function place() {
      const on = box.querySelector<HTMLElement>('[aria-pressed="true"], [aria-current="page"]');
      if (!on) {
        pill.style.opacity = "0";
        delete pill.dataset.ready;
        return;
      }
      pill.style.opacity = "1";
      pill.style.width = `${on.offsetWidth}px`;
      pill.style.height = `${on.offsetHeight}px`;
      pill.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`;
      // Turn gliding on only after the first placement, so it never flies in from the corner.
      if (!("ready" in pill.dataset)) frame = requestAnimationFrame(() => { pill.dataset.ready = ""; });
    }

    place();
    const changes = new MutationObserver(place);
    changes.observe(box, { subtree: true, attributes: true, attributeFilter: ["aria-pressed", "aria-current"] });
    const sizes = new ResizeObserver(place);
    sizes.observe(box);
    for (const child of box.children) sizes.observe(child);
    return () => { cancelAnimationFrame(frame); changes.disconnect(); sizes.disconnect(); };
  }, []);

  return <span ref={ref} className="pill" aria-hidden />;
}
