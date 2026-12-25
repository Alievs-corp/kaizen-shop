"use client";

import { ExportSquare, Like1 } from "iconsax-reactjs";
import { useTranslations } from "next-intl";

import { useVote, useVoteProblem, vote } from "@/components/store/request-votes";
import { useSession } from "@/components/store/session-store";
import type { ProductRequest } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { linkHost } from "@/lib/wishlist";

export function RequestLink({ link }: { link: string }) {
  const t = useTranslations("wishlist");
  const host = linkHost(link);
  return (
    <a
      href={link}
      target="_blank"
      rel="nofollow ugc noopener noreferrer"
      aria-label={t("openLink", { host })}
      className="inline-flex min-h-11 max-w-full items-center gap-1.5 text-sm font-bold text-ink-soft underline underline-offset-4 hover:text-ink"
    >
      <span className="truncate">{host}</span>
      <ExportSquare size={16} className="shrink-0" />
    </a>
  );
}

export function RequestCard({ item }: { item: ProductRequest }) {
  const t = useTranslations("wishlist");
  const user = useSession();
  const { voted, voteCount } = useVote(item);
  const problem = useVoteProblem(item.id);

  return (
    <div className="cel flex h-full items-center gap-4 bg-paper p-4">
      <button
        type="button"
        onClick={() => vote(item, !voted, user)}
        aria-pressed={voted}
        aria-label={t("vote", { name: item.name, count: voteCount })}
        className={cn(
          "flex min-h-20 w-18 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-cel border-2 border-ink transition-transform duration-200 ease-pop hover:-translate-y-0.5 active:translate-y-0.5",
          voted ? "bg-sun" : "bg-paper hover:bg-mist",
        )}
      >
        <Like1 size={22} variant={voted ? "Bold" : "Linear"} />
        <span key={voteCount} className={cn("display text-3xl", voteCount !== item.voteCount && "pop")}>
          {voteCount}
        </span>
      </button>
      <div className="min-w-0 flex-1">
        <h3 className="leading-snug font-extrabold break-words">{item.name}</h3>
        {item.link && <RequestLink link={item.link} />}
        <p role="alert" className="text-sm font-bold text-danger">
          {problem && t(problem)}
        </p>
      </div>
    </div>
  );
}
