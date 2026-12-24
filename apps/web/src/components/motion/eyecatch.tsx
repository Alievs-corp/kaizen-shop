"use client";

import { useSearchParams } from "next/navigation";
import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { Logo } from "@/components/store/logo";
import { usePathname, useRouter } from "@/i18n/navigation";

type Phase = "idle" | "cover" | "reveal";

const coverDuration = 280;
const revealDuration = 320;
const stuckTimeout = 2500;

const EyecatchContext = createContext<((href: string, label?: string) => void) | null>(null);

export function useEyecatch() {
  return useContext(EyecatchContext);
}

function RouteWatcher({ onArrive }: { onArrive: () => void }) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  useEffect(() => {
    onArrive();
  }, [pathname, search, onArrive]);
  return null;
}

export function EyecatchProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [label, setLabel] = useState("");
  const covering = useRef(false);
  const timers = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const timer of timers.current) window.clearTimeout(timer);
    timers.current = [];
  }, []);

  const reveal = useCallback(() => {
    if (!covering.current) return;
    covering.current = false;
    clearTimers();
    setPhase("reveal");
    timers.current.push(window.setTimeout(() => setPhase("idle"), revealDuration));
  }, [clearTimers]);

  const navigate = useCallback(
    (href: string, nextLabel = "") => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        router.push(href);
        return;
      }
      clearTimers();
      covering.current = false;
      setLabel(nextLabel);
      setPhase("cover");
      timers.current.push(
        window.setTimeout(() => {
          covering.current = true;
          router.push(href);
          timers.current.push(window.setTimeout(reveal, stuckTimeout));
        }, coverDuration),
      );
    },
    [clearTimers, reveal, router],
  );

  useEffect(() => clearTimers, [clearTimers]);

  return (
    <EyecatchContext.Provider value={navigate}>
      <Suspense>
        <RouteWatcher onArrive={reveal} />
      </Suspense>
      {children}
      <div className="eyecatch" data-state={phase} aria-hidden>
        <div className="eyecatch-band bg-sakura" />
        <div className="eyecatch-band flex items-center justify-center bg-cobalt text-paper">
          <div className="flex skew-x-12 flex-col items-center gap-3">
            <Logo className="text-6xl sm:text-8xl" tone="paper" />
            <span className="sfx text-2xl text-sun">{label || "カイゼン"}</span>
          </div>
        </div>
      </div>
    </EyecatchContext.Provider>
  );
}
