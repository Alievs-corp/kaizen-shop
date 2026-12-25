"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { burst } from "@/components/motion/burst";
import { flightDelay, startOpening, suspenseDuration, type Opening } from "@/lib/box-opening";

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useBoxOpening() {
  const [opening, setOpening] = useState<Opening>(() => startOpening(prefersReducedMotion()));

  useEffect(() => {
    if (opening.phase !== "suspense") return;
    const timer = window.setTimeout(() => setOpening({ phase: "open", animated: true }), suspenseDuration);
    return () => window.clearTimeout(timer);
  }, [opening.phase]);

  const skip = useCallback(() => setOpening({ phase: "open", animated: false }), []);
  const replay = useCallback(() => setOpening(startOpening(prefersReducedMotion())), []);

  return { ...opening, skip, replay };
}

export function BoxOpening({
  opening: { phase, animated },
  box,
  children,
}: {
  opening: Opening;
  box: ReactNode;
  children: ReactNode;
}) {
  const source = useRef<HTMLDivElement>(null);
  const contents = useRef<HTMLDivElement>(null);
  const open = phase === "open";

  useLayoutEffect(() => {
    const from = source.current;
    const area = contents.current;
    if (!open || !animated || !from || !area) return;
    const origin = from.getBoundingClientRect();
    const targets = Array.from(area.querySelectorAll<HTMLElement>("[data-flight]"));
    const flights = targets.map((target, index) => {
      const place = target.getBoundingClientRect();
      const dx = origin.left + origin.width / 2 - (place.left + place.width / 2);
      const dy = origin.top + origin.height / 2 - (place.top + place.height / 2);
      const lean = index % 2 === 0 ? -14 : 14;
      return target.animate(
        [
          { transform: `translate(${dx}px, ${dy}px) scale(0.15) rotate(${lean}deg)`, opacity: 0 },
          { transform: `translate(${dx * 0.7}px, ${dy - 90}px) scale(0.6) rotate(${lean}deg)`, opacity: 1, offset: 0.35 },
          { transform: "none", opacity: 1 },
        ],
        {
          duration: 700,
          delay: flightDelay(index, targets.length),
          easing: "cubic-bezier(0.2, 1.25, 0.35, 1)",
          fill: "backwards",
        },
      );
    });
    burst(from);
    return () => flights.forEach((flight) => flight.cancel());
  }, [open, animated]);

  return (
    <>
      <div className="box-opening" data-phase={phase}>
        <div ref={source} className="relative">
          {box}
        </div>
      </div>
      <div ref={contents} className={open ? undefined : "invisible"}>
        {children}
      </div>
    </>
  );
}
