import type { ReactNode } from "react";

import type { EntryResult, GiveawayPhase } from "@/lib/api/types";
import type { EventStage } from "@/lib/activity";
import { cn } from "@/lib/utils";

export const stageTone: Record<EventStage, string> = {
  open: "bg-mint",
  full: "bg-sun",
  closed: "bg-mist-deep",
  started: "bg-sakura",
  past: "bg-mist-deep",
  cancelled: "bg-paper text-danger",
};

export const phaseTone: Record<GiveawayPhase, string> = {
  UPCOMING: "bg-sun",
  OPEN: "bg-mint",
  CLOSED: "bg-mist-deep",
  DRAWN: "bg-paper",
};

export const resultTone: Record<EntryResult, string> = {
  PENDING: "bg-sun",
  WON: "bg-mint",
  LOST: "bg-mist-deep",
};

export function ActivityBadge({ tone, children }: { tone: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-extrabold text-ink",
        tone,
      )}
    >
      {children}
    </span>
  );
}
