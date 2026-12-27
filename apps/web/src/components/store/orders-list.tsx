"use client";

import { ArrowRight2 } from "iconsax-reactjs";
import Image from "next/image";
import { useTranslations } from "next-intl";

import { AccountGate } from "@/components/store/account-gate";
import { PanelAlert, PanelSkeleton } from "@/components/store/status-panel";
import { StoreImage } from "@/components/store/store-image";
import { TransitionLink } from "@/components/store/transition-link";
import { usePages } from "@/components/store/use-pages";
import type { OrderRow } from "@/lib/api/types";
import { formatDateTime } from "@/lib/dates";
import { formatPrice } from "@/lib/money";
import { statusTone } from "@/lib/orders";
import { cn } from "@/lib/utils";

const pageSize = 10;

function OrderCard({ order }: { order: OrderRow }) {
  const t = useTranslations("orders");
  return (
    <li className="relative cel space-y-3 bg-paper p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold">
          <TransitionLink
            href={`/account/orders/${order.id}`}
            transitionLabel="マイページ"
            aria-label={t("openNamed", { number: String(order.number) })}
            className="after:absolute after:inset-0 after:rounded-cel"
          >
            {t("number", { number: String(order.number) })}
          </TransitionLink>
        </h2>
        <span
          className={cn(
            "rounded-full border-2 border-ink px-3 py-0.5 text-sm font-extrabold",
            statusTone(order.status),
          )}
        >
          {t(`headline.${order.status}`)}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 gap-2" aria-hidden>
          {order.images.slice(0, 3).map((url, index) => (
            <span key={index} className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-mist">
              <StoreImage src={url} alt="" fill sizes="3.5rem" className="object-contain p-1" />
            </span>
          ))}
        </div>
        <div className="text-right">
          <p className="display text-3xl">{formatPrice(order.total)}</p>
          <p className="text-sm font-medium text-ink-soft">{t("items", { count: order.itemCount })}</p>
        </div>
        <ArrowRight2 size={20} className="shrink-0" />
      </div>
      <p className="text-sm font-medium text-ink-soft">{formatDateTime(order.createdAt)}</p>
    </li>
  );
}

function Orders() {
  const t = useTranslations("orders");
  const { items, hasMore, failed, busy, more, reload } = usePages<OrderRow>("me/orders", pageSize, null);

  if (items === null && !failed) return <PanelSkeleton label={t("loading")} />;

  if (items?.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-8 text-center">
        <Image src="/brand/mascot.webp" alt="" width={150} height={304} />
        <p className="text-lg font-extrabold">{t("empty")}</p>
        <TransitionLink href="/catalog" transitionLabel="カタログ" className="btn btn-sun">
          {t("toCatalog")}
        </TransitionLink>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-5">
      {items && (
        <ul className="space-y-4">
          {items.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </ul>
      )}
      {failed && (
        <>
          <PanelAlert>{t("failed")}</PanelAlert>
          <button type="button" onClick={items ? more : reload} className="chip min-h-11 cursor-pointer">
            {t("retry")}
          </button>
        </>
      )}
      {hasMore && !failed && (
        <button type="button" onClick={more} disabled={busy} className="chip min-h-11 cursor-pointer">
          {busy ? t("loading") : t("more")}
        </button>
      )}
    </div>
  );
}

export function OrdersList() {
  return <AccountGate>{() => <Orders />}</AccountGate>;
}
