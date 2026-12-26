"use client";

import { useTranslations } from "next-intl";

import { PanelAlert, PanelSkeleton, StatusPanel } from "@/components/store/status-panel";
import { usePages } from "@/components/store/use-pages";
import type { BonusEntry } from "@/lib/api/types";
import { formatDateTime } from "@/lib/dates";
import { formatChange } from "@/lib/loyalty";
import { formatAmount } from "@/lib/money";
import { cn } from "@/lib/utils";

const pageSize = 10;

export function BonusHistory() {
  const t = useTranslations("bonuses");
  const account = useTranslations("account");
  const { items, hasMore, failed, busy, more, reload } = usePages<BonusEntry>(
    "me/bonuses/entries",
    pageSize,
    null,
  );

  if (items === null && !failed) return <PanelSkeleton label={account("loading")} />;

  return (
    <StatusPanel title={t("history")} tone="bg-paper">
      {items?.length === 0 && <p className="font-medium">{t("historyEmpty")}</p>}
      {items && items.length > 0 && (
        <ul className="divide-mist-deep divide-y-2">
          {items.map((entry) => (
            <li key={entry.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <p className="font-extrabold break-words">{t(`kind.${entry.kind}`)}</p>
                <p className="text-ink-soft text-sm font-medium">{formatDateTime(entry.createdAt)}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className={cn("text-lg font-extrabold", entry.amount.startsWith("-") && "text-danger")}>
                  {formatChange(entry.amount)}
                </p>
                <p className="text-ink-soft text-sm font-medium">
                  {t("balanceAfter", { amount: formatAmount(entry.balanceAfter) })}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {failed && (
        <>
          <PanelAlert>{t("historyFailed")}</PanelAlert>
          <button type="button" onClick={items ? more : reload} className="chip min-h-11 cursor-pointer">
            {account("retry")}
          </button>
        </>
      )}
      {hasMore && !failed && (
        <button type="button" onClick={more} disabled={busy} className="chip min-h-11 cursor-pointer">
          {busy ? account("loading") : t("more")}
        </button>
      )}
    </StatusPanel>
  );
}
