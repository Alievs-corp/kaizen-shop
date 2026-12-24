"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function PointerParallax({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || !window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let frame = 0;
    function move(event: globalThis.PointerEvent) {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        node?.style.setProperty("--px", String(event.clientX / window.innerWidth - 0.5));
        node?.style.setProperty("--py", String(event.clientY / window.innerHeight - 0.5));
      });
    }
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

export function Layer({ depth, children, className }: { depth: number; children: ReactNode; className?: string }) {
  return (
    <div
      className={className}
      style={{
        transform: `translate3d(calc(var(--px, 0) * ${depth}px), calc(var(--py, 0) * ${depth}px), 0)`,
        transition: "transform 300ms var(--ease-out-soft)",
      }}
    >
      {children}
    </div>
  );
}
