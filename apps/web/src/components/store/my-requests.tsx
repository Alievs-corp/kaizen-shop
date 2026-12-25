"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";

import { RequestLink } from "@/components/store/request-card";
import { TransitionLink } from "@/components/store/transition-link";
import { usePages } from "@/components/store/use-pages";
import type { ProductRequest, ProductRequestStatus } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const statusTone: Record<ProductRequestStatus, string> = {
  PENDING: "bg-sun",
  APPROVED: "bg-mint",
  REJECTED: "bg-mist-deep",
  FULFILLED: "bg-sakura",
};

export function MyRequests({ version }: { version: number }) {
  const t = useTranslations("wishlist");
  const { items, hasMore, failed, busy, more, reload } = usePages<ProductRequest>("wishlist/requests/mine", 10, null);

  useEffect(() => {
    if (version > 0) reload();
  }, [version, reload]);

  return (
    <section className="border-t-2 border-ink pt-6">
      <h2 className="display mb-4 text-3xl">{t("mine")}</h2>
      {items === null && !failed && <div aria-busy="true" className="h-20 animate-pulse rounded-cel bg-mist" />}
      {items?.length === 0 && <p className="font-medium text-ink-soft">{t("mineEmpty")}</p>}
      {items && items.length > 0 && (
        <ul className="divide-y-2 divide-mist-deep">
          {items.map((item) => (
            <li key={item.id} className="py-3 first:pt-0">
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 font-extrabold break-words">{item.name}</p>
                <span
                  className={cn(
                    "shrink-0 rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-extrabold",
                    statusTone[item.status],
                  )}
                >
                  {t(`status.${item.status}`)}
                </span>
              </div>
              {item.product?.active ? (
                <TransitionLink
                  href={`/product/${item.product.slug}`}
                  className="inline-flex min-h-11 items-center text-sm font-bold underline underline-offset-4"
                >
                  {item.product.name}
                </TransitionLink>
              ) : (
                item.link && <RequestLink link={item.link} />
              )}
            </li>
          ))}
        </ul>
      )}
      {failed && (
        <div role="alert" className="mt-3 flex flex-wrap items-center gap-3">
          <p className="font-bold">{t("mineFailed")}</p>
          <button type="button" onClick={items ? more : reload} className="chip min-h-11 cursor-pointer">
            {t("retry")}
          </button>
        </div>
      )}
      {hasMore && !failed && (
        <button type="button" onClick={more} disabled={busy} className="chip mt-3 min-h-11 cursor-pointer">
          {busy ? t("loading") : t("more")}
        </button>
      )}
    </section>
  );
}
