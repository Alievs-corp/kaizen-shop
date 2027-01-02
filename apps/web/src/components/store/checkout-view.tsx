"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { AccountGate, useOwn } from "@/components/store/account-gate";
import { clearCartOffers, keepOnly, useCart, useCartOffers } from "@/components/store/cart-store";
import { ContactFields, DeliveryFields } from "@/components/store/checkout-fields";
import { OrderTotals } from "@/components/store/order-totals";
import { endSession, reloadUser } from "@/components/store/session-store";
import { PanelAlert, PanelSkeleton } from "@/components/store/status-panel";
import { TransitionLink } from "@/components/store/transition-link";
import { useOrderPreview } from "@/components/store/use-order-preview";
import { usePayment } from "@/components/store/use-payment";
import { useRouter } from "@/i18n/navigation";
import type { Address, Order, OrderPreview, User } from "@/lib/api/types";
import { request, RequestError } from "@/lib/backend";
import {
  checkoutSteps,
  checkoutValues,
  checkStep,
  createRequestIds,
  orderBody,
  orderRefusal,
  type CheckoutErrors,
  type CheckoutStep,
} from "@/lib/checkout";
import { comparePrices, formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";

type Problem = "changed" | "unpaid" | "offerRefused" | "tooMany" | "failed" | "invalid";

function Steps({ current, onOpen }: { current: CheckoutStep; onOpen: (step: CheckoutStep) => void }) {
  const t = useTranslations("checkout");
  const reached = checkoutSteps.indexOf(current);
  return (
    <ol aria-label={t("stepsLabel")} className="flex flex-wrap gap-2">
      {checkoutSteps.map((step, index) => (
        <li key={step} aria-current={step === current ? "step" : undefined}>
          {index < reached ? (
            <button type="button" onClick={() => onOpen(step)} className="chip min-h-11 cursor-pointer bg-mint">
              {index + 1}. {t(`steps.${step}`)}
            </button>
          ) : (
            <span
              className={cn(
                "inline-flex min-h-11 items-center rounded-full border-2 border-ink px-4 font-extrabold",
                step === current ? "bg-ink text-paper" : "bg-mist text-ink-soft",
              )}
            >
              {index + 1}. {t(`steps.${step}`)}
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}

function Summary({ preview, waiting }: { preview: OrderPreview | null; waiting: boolean }) {
  const t = useTranslations("checkout");
  const orders = useTranslations("orders");
  if (!preview) return <PanelSkeleton label={t("calculating")} />;
  const { quote, deliveryFee, total } = preview;
  return (
    <aside
      aria-busy={waiting}
      className={cn("cel tint-cobalt tint-field space-y-4 p-5 sm:p-6 lg:sticky lg:top-28", waiting && "opacity-70")}
    >
      <h2 className="display text-4xl">{t("summary")}</h2>
      <ul className="space-y-2 font-medium">
        {quote.lines.map((line) => (
          <li key={line.variantId} className="flex justify-between gap-4">
            <span className="min-w-0 break-words">
              {[line.name, line.variantName].filter(Boolean).join(", ")}
              <span className="block text-sm">{orders("quantity", { count: line.quantity })}</span>
            </span>
            <span className="whitespace-nowrap">{formatPrice(line.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <OrderTotals
        totals={{
          subtotal: quote.subtotal,
          campaignDiscount: quote.campaignDiscount,
          promoDiscount: quote.promo?.discount ?? "0",
          bonusesUsed: quote.bonuses?.used ?? "0",
          certificateUsed: quote.certificate?.used ?? "0",
          deliveryFee,
          total,
        }}
      />
    </aside>
  );
}

function EmptyCart() {
  const cart = useTranslations("cart");
  return (
    <div className="flex flex-col items-center gap-4 py-12 text-center">
      <Image src="/brand/mascot.webp" alt="" width={150} height={304} />
      <p className="display text-4xl">{cart("empty")}</p>
      <TransitionLink href="/catalog" className="btn btn-sun" transitionLabel="カタログ">
        {cart("toCatalog")}
      </TransitionLink>
    </div>
  );
}

function Checkout({ user }: { user: User }) {
  const t = useTranslations("checkout");
  const locale = useLocale();
  const router = useRouter();
  const pay = usePayment();
  const items = useCart();
  const offers = useCartOffers();
  const [step, setStep] = useState<CheckoutStep>("contact");
  const [values, setValues] = useState(() => checkoutValues(user));
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [problem, setProblem] = useState<Problem | null>(null);
  const [placing, setPlacing] = useState(false);
  const [requestIdFor] = useState(() => createRequestIds());
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const { data: addresses } = useOwn<Address[]>("/me/addresses");
  const { shown, current, failed, refresh } = useOrderPreview(items, offers, values);

  useEffect(() => {
    if (moved.current) heading.current?.focus();
    moved.current = true;
  }, [step]);

  useEffect(() => {
    const [field] = Object.keys(errors);
    if (field) form.current?.querySelector<HTMLElement>(`[data-field="${field}"]`)?.focus();
  }, [errors]);

  function open(next: CheckoutStep) {
    setErrors({});
    setProblem(null);
    setStep(next);
  }

  function refuse(error: unknown) {
    const { status, reason, fields } =
      error instanceof RequestError ? error : { status: 0, reason: "", fields: {} };
    const refusal = orderRefusal(status, reason, fields);
    setPlacing(false);
    if (refusal.kind === "signedOut") return endSession();
    setProblem(refusal.kind);
    if (refusal.kind === "invalid") {
      setStep(refusal.step);
      setErrors(refusal.errors);
    }
    if (refusal.kind === "changed" || refusal.kind === "offerRefused") refresh();
  }

  async function place(preview: OrderPreview) {
    setPlacing(true);
    setProblem(null);
    const body = orderBody(preview, offers, values);
    let order: Order;
    try {
      order = await request<Order>("/api/backend/orders", {
        method: "POST",
        body: { ...body, requestId: requestIdFor(body) },
        locale,
      });
    } catch (error) {
      return refuse(error);
    }
    keepOnly([]);
    clearCartOffers();
    void reloadUser();
    if (order.status !== "PENDING_PAYMENT") return router.replace(`/checkout/result?order=${order.id}`);
    try {
      await pay(order.id);
    } catch {
      router.replace(`/account/orders/${order.id}`);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (placing) return;
    if (step === "payment") {
      if (current && current.quote.lines.length > 0) void place(current);
      return;
    }
    const found = checkStep(step, values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    open(step === "contact" ? "delivery" : "payment");
  }

  if (items.length === 0) return placing ? <PanelSkeleton label={t("placing")} /> : <EmptyCart />;

  const free = current !== null && comparePrices(current.total, "0") === 0;
  const fields = { values, errors, onChange: setValues };

  return (
    <div className="space-y-6">
      <Steps current={step} onOpen={open} />
      <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr] lg:items-start">
        <form
          ref={form}
          onSubmit={submit}
          noValidate
          className="cel min-w-0 space-y-6 bg-paper p-5 sm:p-6"
        >
          <h2 ref={heading} tabIndex={-1} className="display text-4xl outline-none">
            {t(`steps.${step}`)}
          </h2>
          {step === "contact" && <ContactFields {...fields} />}
          {step === "delivery" && <DeliveryFields {...fields} addresses={addresses ?? []} />}
          {step === "payment" && (
            <div className="space-y-3 font-medium">
              <dl className="space-y-3">
                <div className="rounded-cel bg-mist p-4">
                  <dt className="text-sm font-extrabold">{t("steps.contact")}</dt>
                  <dd className="break-words">{`${values.contactName.trim()}, ${values.contactPhone}`}</dd>
                </div>
                <div className="rounded-cel bg-mist p-4">
                  <dt className="text-sm font-extrabold">{t("steps.delivery")}</dt>
                  <dd className="break-words">
                    {values.fulfilment === "DELIVERY"
                      ? `${t("DELIVERY")}: ${values.city.trim()}, ${values.line.trim()}`
                      : t("PICKUP")}
                  </dd>
                </div>
              </dl>
              <p>{t(free ? "paymentFree" : "paymentText")}</p>
              {!free && <p>{t("reserve")}</p>}
            </div>
          )}
          {failed && (
            <div className="flex flex-wrap items-center gap-3">
              <PanelAlert>{t("previewFailed")}</PanelAlert>
              <button type="button" onClick={refresh} className="chip min-h-11 cursor-pointer">
                {t("retry")}
              </button>
            </div>
          )}
          {problem && <PanelAlert>{t(problem)}</PanelAlert>}
          {problem === "unpaid" && (
            <TransitionLink href="/account/orders" transitionLabel="マイページ" className="chip min-h-11">
              {t("toOrders")}
            </TransitionLink>
          )}
          <div className="flex flex-wrap gap-3">
            {step === "payment" ? (
              <button type="submit" disabled={placing || !current} className="btn btn-sakura">
                {placing
                  ? t("placing")
                  : !current
                    ? t("calculating")
                    : free
                      ? t("placeFree")
                      : t("place", { amount: formatPrice(current.total) })}
              </button>
            ) : (
              <button type="submit" className="btn btn-sun">
                {t("next")}
              </button>
            )}
            {step === "contact" ? (
              <TransitionLink href="/cart" transitionLabel="カート" className="btn btn-paper">
                {t("toCart")}
              </TransitionLink>
            ) : (
              <button
                type="button"
                disabled={placing}
                onClick={() => open(step === "payment" ? "delivery" : "contact")}
                className="btn btn-paper"
              >
                {t("back")}
              </button>
            )}
          </div>
        </form>
        <Summary preview={shown} waiting={!current && !failed} />
      </div>
    </div>
  );
}

export function CheckoutView() {
  const t = useTranslations("checkout");
  return (
    <AccountGate nav={false} signedOut={t("signedOut")}>
      {(user) => <Checkout user={user} />}
    </AccountGate>
  );
}
