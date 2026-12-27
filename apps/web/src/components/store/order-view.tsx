"use client";

import { TickCircle } from "iconsax-reactjs";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { AccountGate, useOwn } from "@/components/store/account-gate";
import { OrderTotals } from "@/components/store/order-totals";
import { endSession } from "@/components/store/session-store";
import { PanelAlert, PanelSkeleton, StatusPanel } from "@/components/store/status-panel";
import { StoreImage } from "@/components/store/store-image";
import { TransitionLink } from "@/components/store/transition-link";
import { usePayment } from "@/components/store/use-payment";
import type { Order } from "@/lib/api/types";
import { request, statusOf } from "@/lib/backend";
import { formatDateTime } from "@/lib/dates";
import { formatPrice } from "@/lib/money";
import { orderProgress, refreshInterval, statusTone } from "@/lib/orders";
import { cn } from "@/lib/utils";

function refreshAfter(order: Order): number {
  return refreshInterval(order.status);
}

function UnpaidActions({ order, onChanged }: { order: Order; onChanged: () => void }) {
  const t = useTranslations("orders");
  const locale = useLocale();
  const pay = usePayment();
  const [busy, setBusy] = useState<"pay" | "cancel" | null>(null);
  const [asking, setAsking] = useState(false);
  const [problem, setProblem] = useState<"payFailed" | "payClosed" | "cancelFailed" | null>(null);

  async function startPayment() {
    setBusy("pay");
    setProblem(null);
    try {
      await pay(order.id);
    } catch (error) {
      const status = statusOf(error);
      if (status === 401) endSession();
      else setProblem(status === 409 ? "payClosed" : "payFailed");
      if (status === 409) onChanged();
      setBusy(null);
    }
  }

  async function cancel() {
    setBusy("cancel");
    setProblem(null);
    try {
      await request<Order>(`/api/backend/me/orders/${order.id}/cancel`, { method: "POST", locale });
    } catch (error) {
      if (statusOf(error) === 401) endSession();
      else setProblem("cancelFailed");
    }
    setAsking(false);
    setBusy(null);
    onChanged();
  }

  return (
    <div className="space-y-3">
      {order.reservedUntil && (
        <p className="font-medium">{t("reservedUntil", { date: formatDateTime(order.reservedUntil) })}</p>
      )}
      {problem && <PanelAlert>{t(problem)}</PanelAlert>}
      {asking ? (
        <div role="group" aria-label={t("cancelQuestion")} className="flex flex-wrap gap-2">
          <p className="w-full font-extrabold">{t("cancelQuestion")}</p>
          <button
            type="button"
            onClick={cancel}
            disabled={busy !== null}
            className="chip min-h-11 cursor-pointer bg-sakura"
          >
            {busy === "cancel" ? t("paying") : t("cancelYes")}
          </button>
          <button
            type="button"
            onClick={() => setAsking(false)}
            disabled={busy !== null}
            autoFocus
            className="chip min-h-11 cursor-pointer"
          >
            {t("cancelNo")}
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={startPayment} disabled={busy !== null} className="btn btn-sakura">
            {busy === "pay" ? t("paying") : t("pay", { amount: formatPrice(order.total) })}
          </button>
          <button
            type="button"
            onClick={() => setAsking(true)}
            disabled={busy !== null}
            className="chip min-h-11 cursor-pointer"
          >
            {t("cancel")}
          </button>
        </div>
      )}
    </div>
  );
}

function Progress({ order }: { order: Order }) {
  const t = useTranslations("orders");
  return (
    <StatusPanel title={t("history")} tone="bg-paper">
      <ol className="space-y-3">
        {orderProgress(order).map((step) => (
          <li
            key={step.status}
            aria-current={step.status === order.status ? "step" : undefined}
            className={cn("flex items-start gap-3", step.at === null && "text-ink-soft")}
          >
            <TickCircle size={24} variant={step.at ? "Bold" : "Linear"} className="shrink-0" />
            <span className="min-w-0">
              <span className="block font-extrabold">{t(`headline.${step.status}`)}</span>
              {step.at && (
                <span className="block text-sm font-medium text-ink-soft">{formatDateTime(step.at)}</span>
              )}
            </span>
          </li>
        ))}
      </ol>
    </StatusPanel>
  );
}

function Items({ order }: { order: Order }) {
  const t = useTranslations("orders");
  return (
    <StatusPanel title={t("products")} tone="bg-paper">
      <ul className="divide-y-2 divide-mist-deep">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 py-3 first:pt-0">
            <span className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-mist">
              {item.imageUrl && (
                <StoreImage src={item.imageUrl} alt="" fill sizes="4rem" className="object-contain p-1" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <TransitionLink href={`/product/${item.slug}`} className="font-extrabold break-words">
                {item.name}
              </TransitionLink>
              <p className="text-sm font-medium text-ink-soft">
                {[item.variantName, t("quantity", { count: item.quantity })].filter(Boolean).join(" · ")}
              </p>
            </div>
            <p className="font-extrabold whitespace-nowrap">{formatPrice(item.lineTotal)}</p>
          </li>
        ))}
      </ul>
      <OrderTotals
        totals={{ ...order, deliveryFee: order.fulfilment === "DELIVERY" ? order.deliveryFee : null }}
      />
    </StatusPanel>
  );
}

function Place({ order }: { order: Order }) {
  const t = useTranslations("orders");
  const lines = order.branch
    ? [order.branch.name, order.branch.address]
    : order.delivery
      ? [order.delivery.zone, `${order.delivery.city}, ${order.delivery.line}`, order.delivery.note]
      : [];
  return (
    <StatusPanel title={t(order.branch ? "place" : "address")} tone="bg-paper">
      <address className="font-medium break-words not-italic">
        {lines.filter(Boolean).map((line, index) => (
          <span key={index} className="block">
            {line}
          </span>
        ))}
      </address>
      <div className="font-medium">
        <p className="text-sm font-extrabold">{t("contact")}</p>
        <p className="break-words">{order.contactName}</p>
        <p>{order.contactPhone}</p>
      </div>
    </StatusPanel>
  );
}

function OrderDetails({ id, paying }: { id: string; paying: boolean }) {
  const t = useTranslations("orders");
  const { data: order, failure, loading, reload } = useOwn<Order>(`/me/orders/${id}`, refreshAfter);

  if (loading) return <PanelSkeleton label={t("loading")} />;

  if (!order) {
    const missing = failure === 404 || failure === 400;
    return (
      <div role="alert" className="flex flex-col items-center gap-4 py-12 text-center">
        <p className="font-extrabold">{t(missing ? "missing" : "failed")}</p>
        {missing ? (
          <TransitionLink href="/account/orders" transitionLabel="マイページ" className="btn btn-sun">
            {t("all")}
          </TransitionLink>
        ) : (
          <button type="button" onClick={reload} className="btn btn-sun">
            {t("retry")}
          </button>
        )}
      </div>
    );
  }

  const unpaid = order.status === "PENDING_PAYMENT";
  return (
    <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr] lg:items-start">
      <div className="min-w-0 space-y-8">
        <section className={cn("cel space-y-4 p-5 sm:p-6", statusTone(order.status))}>
          <p className="font-extrabold">{t("number", { number: String(order.number) })}</p>
          <div role="status" className="space-y-2">
            <h2 className="display text-5xl">{t(`headline.${order.status}`)}</h2>
            <p className="font-bold">{unpaid && paying ? t("waiting") : t(`explain.${order.status}`)}</p>
          </div>
          {unpaid && <UnpaidActions order={order} onChanged={reload} />}
          {failure !== null && <p className="text-sm font-bold">{t("stale")}</p>}
        </section>
        <Items order={order} />
      </div>
      <div className="min-w-0 space-y-8">
        <Progress order={order} />
        <Place order={order} />
        <TransitionLink href="/account/orders" transitionLabel="マイページ" className="chip min-h-11">
          {t("all")}
        </TransitionLink>
      </div>
    </div>
  );
}

export function OrderView({ id, paying = false }: { id: string; paying?: boolean }) {
  return <AccountGate nav={!paying}>{() => <OrderDetails id={id} paying={paying} />}</AccountGate>;
}
