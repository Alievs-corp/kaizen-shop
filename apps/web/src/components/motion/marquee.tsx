import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type MarqueeProps = {
  children: ReactNode;
  className?: string;
  reverse?: boolean;
  duration?: number;
};

export function Marquee({ children, className, reverse, duration }: MarqueeProps) {
  return (
    <div className={cn("marquee-host overflow-hidden", className)}>
      <div
        className={cn("marquee", reverse && "marquee-reverse")}
        style={duration ? { ["--marquee-duration" as string]: `${duration}s` } : undefined}
      >
        <div className="flex shrink-0 items-center">{children}</div>
        <div className="flex shrink-0 items-center" aria-hidden inert>
          {children}
        </div>
      </div>
    </div>
  );
}
