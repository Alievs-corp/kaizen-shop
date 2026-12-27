"use client";

import { ArrowRight } from "iconsax-reactjs";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";

import { ConsentSettings } from "@/components/store/consent-settings";
import { TransitionLink } from "@/components/store/transition-link";
import { useBackend } from "@/hooks/use-backend";
import { backend } from "@/lib/api/browser";
import type { StoreNotification } from "@/lib/api/support";
import type { Page } from "@/lib/api/types";
import { formatDateTime } from "@/lib/dates";
import { mergeMessages, nextOlderPage } from "@/lib/messages";
import { cn } from "@/lib/utils";

const pageSize = 20;

const kindKeys = {
  BACK_IN_STOCK: "backInStock",
  REQUEST_FULFILLED: "requestFulfilled",
  NEW_PRODUCT: "newProduct",
  NEWS: "news",
  ORDER_STATUS: "orderStatus",
} as const;

function NotificationCard({ notification }: { notification: StoreNotification }) {
  const t = useTranslations("notifications");
  const statuses = useTranslations("orderStatuses");
  const { kind, product, order, title, text, read, createdAt } = notification;
  const heading = order ? t("order", { number: String(order.number), status: statuses(order.status) }) : title || product?.name;

  return (
    <li className={cn("rounded-cel border-2 border-ink p-4", read ? "bg-paper" : "bg-sun")}>
      <p className="text-sm font-bold">
        {t(`kinds.${kindKeys[kind]}`)}
        {" · "}
        {formatDateTime(createdAt)}
      </p>
      <h3 className="mt-1 text-lg font-extrabold wrap-anywhere">{heading}</h3>
      {text && <p className="mt-1 font-medium wrap-anywhere whitespace-pre-wrap">{text}</p>}
      {order && (
        <TransitionLink href={`/account/orders/${order.id}`} transitionLabel="マイページ" className="chip mt-3">
          {t("openOrder")}
          <ArrowRight size={16} />
        </TransitionLink>
      )}
      {product?.active && (
        <TransitionLink href={`/product/${product.slug}`} className="chip mt-3">
          {t("open")}
          <ArrowRight size={16} />
        </TransitionLink>
      )}
    </li>
  );
}

export function NotificationList() {
  const t = useTranslations("notifications");
  const locale = useLocale();
  const { data, failure, loading, reload } = useBackend<Page<StoreNotification>>(`/notifications?size=${pageSize}`, 60_000);
  const [older, setOlder] = useState<StoreNotification[]>([]);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [olderFailed, setOlderFailed] = useState(false);
  const shown = useMemo(() => mergeMessages(older, data?.content ?? []).reverse(), [older, data]);
  const hasUnread = shown.some((notification) => !notification.read);

  useEffect(() => {
    if (hasUnread) backend("/notifications/read", { method: "POST", locale }).catch(() => undefined);
  }, [hasUnread, locale]);

  async function loadOlder() {
    setLoadingOlder(true);
    setOlderFailed(false);
    try {
      const page = nextOlderPage(shown.length, pageSize);
      const next = await backend<Page<StoreNotification>>(`/notifications?size=${pageSize}&page=${page}`, { locale });
      setOlder((previous) => mergeMessages(mergeMessages(previous, shown), next.content));
    } catch {
      setOlderFailed(true);
    } finally {
      setLoadingOlder(false);
    }
  }

  if (failure === 401) {
    return (
      <div className="wrap space-y-5 py-10 sm:py-14">
        <p className="max-w-xl text-lg font-bold">{t("guest")}</p>
        <TransitionLink href="/support" className="btn btn-sun" transitionLabel="ヘルプ">
          {t("toSupport")}
        </TransitionLink>
      </div>
    );
  }

  return (
    <div className="wrap grid items-start gap-8 py-10 sm:py-14 lg:grid-cols-[1.4fr_1fr]">
      <section className="min-w-0 space-y-5 max-lg:order-2">
        <h2 className="display text-4xl sm:text-5xl">{t("listTitle")}</h2>
        {loading && (
          <div className="space-y-3" aria-busy="true">
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-28 animate-pulse rounded-cel bg-mist" />
            ))}
          </div>
        )}
        {!data && failure !== null && (
          <div className="space-y-4">
            <p role="alert" className="font-bold">
              {t("loadFailed")}
            </p>
            <button type="button" onClick={reload} className="btn btn-sun">
              {t("retry")}
            </button>
          </div>
        )}
        {data && shown.length === 0 && <p className="text-lg font-bold">{t("empty")}</p>}
        {shown.length > 0 && (
          <ul className="space-y-3">
            {shown.map((notification) => (
              <NotificationCard key={notification.id} notification={notification} />
            ))}
          </ul>
        )}
        {olderFailed && (
          <p role="alert" className="font-bold text-danger">
            {t("loadFailed")}
          </p>
        )}
        {data && shown.length < data.totalElements && (
          <button type="button" onClick={loadOlder} disabled={loadingOlder} className="btn btn-paper">
            {t("older")}
          </button>
        )}
      </section>
      <ConsentSettings />
    </div>
  );
}
