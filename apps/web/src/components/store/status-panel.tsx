import type { ReactNode, Ref } from "react";
import { useId } from "react";

import { cn } from "@/lib/utils";

export function StatusPanel({
  ref,
  title,
  tone = "bg-mist",
  icon,
  children,
}: {
  ref?: Ref<HTMLElement>;
  title: string;
  tone?: string;
  icon?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-labelledby={id}
      className={cn("cel scroll-mt-28 space-y-4 p-5 text-ink sm:p-6", tone)}
    >
      <div className="flex items-start gap-3">
        {icon}
        <h2 id={id} className="display text-4xl">
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}

export function PanelAlert({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-cel border-2 border-danger bg-paper px-4 py-2.5 font-bold text-danger empty:hidden"
    >
      {children}
    </p>
  );
}

export function PanelSkeleton({ label }: { label: string }) {
  return (
    <div role="status" className="h-52 animate-pulse rounded-cel bg-mist">
      <span className="sr-only">{label}</span>
    </div>
  );
}
