import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("on-field size-[1em]", className)} aria-hidden focusable="false">
      <rect x="1.5" y="1.5" width="37" height="37" rx="10" className="fill-sun stroke-ink" strokeWidth="3" />
      <path d="M9 31V9h6.5v22z" className="fill-ink" />
      <path d="M18 31v-6.5h5V18h5v-6.5h4.5V18h-5v6.5h-4V31z" className="fill-cobalt" />
      <path d="M22.500 26.5 32.500 31h-10z" className="fill-sakura" />
    </svg>
  );
}

export function Logo({ className, tone = "ink" }: { className?: string; tone?: "ink" | "paper" }) {
  return (
    <span className={cn("inline-flex items-center gap-[0.22em] leading-none", className)}>
      <LogoMark className="size-[0.9em]" />
      <span lang="en" className={cn("display", tone === "paper" ? "text-paper" : "text-ink")}>
        Kaizen
      </span>
      <span className="sr-only">Shop</span>
    </span>
  );
}
