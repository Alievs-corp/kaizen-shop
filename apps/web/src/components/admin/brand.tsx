import { cn } from "@/lib/utils";

export function Brand({ className, wordmarkClassName }: { className?: string; wordmarkClassName?: string }) {
  return (
    <span lang="en" className={cn("flex items-center gap-2.5", className)}>
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 -rotate-3 items-center justify-center rounded-lg border-2 border-ink bg-sun font-display text-2xl leading-none font-black text-ink italic shadow-[3px_3px_0_0_var(--sakura)]"
      >
        K
      </span>
      <span className={cn("flex min-w-0 flex-col", wordmarkClassName)}>
        <span className="font-display text-2xl leading-none font-black whitespace-nowrap uppercase italic">
          Kaizen Shop
        </span>
        <span className="text-xs font-bold opacity-70">Admin</span>
      </span>
    </span>
  );
}
