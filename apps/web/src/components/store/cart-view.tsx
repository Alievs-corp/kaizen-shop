"use client";

import { Add, Minus, Trash } from "iconsax-reactjs";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { CartOffersPanel } from "@/components/store/cart-offers";
import {
  clearCartOffers,
  keepOnly,
  setQuantity,
  useCart,
  useCartOffers,
} from "@/components/store/cart-store";
import { endSession, useSession } from "@/components/store/session-store";
import { StoreImage } from "@/components/store/store-image";
import { TransitionLink } from "@/components/store/transition-link";
import type { CartItemInput, CartQuote } from "@/lib/api/types";
import { request, statusOf } from "@/lib/backend";
import {
  hasOffers,
  lostSession,
  offersBody,
  quoteFailure,
  type CartOffers,
  type QuoteFailure,
} from "@/lib/cart-offers";
import { comparePrices, formatAmount, formatPrice } from "@/lib/money";

type Priced = { quote: CartQuote; offers: CartOffers; person: string | null };

function askForQuote(items: CartItemInput[], offers: CartOffers, locale: string) {
  return request<CartQuote>("/api/backend/cart/quote", {
    method: "POST",
    body: { items, ...offersBody(offers) },
    locale,
  });
}

function Empty() {
  const t = useTranslations("cart");
  return (
    <div className="flex flex-col items-center gap-4 py-12 text-center">
      <Image src="/brand/mascot.webp" alt="" width={150} height={304} className="float" />
      <p className="display text-4xl">{t("empty")}</p>
      <p className="text-ink-soft max-w-sm font-medium">{t("emptyText")}</p>
      <TransitionLink href="/catalog" className="btn btn-sun" transitionLabel="カタログ">
        {t("toCatalog")}
      </TransitionLink>
    </div>
  );
}

function Summary({ quote, guest }: { quote: CartQuote; guest: boolean }) {
  const t = useTranslations("cart");
  const discounts = [
    [t("campaignDiscount"), quote.campaignDiscount],
    [t("promoDiscount"), quote.promo?.discount ?? "0"],
    [t("bonusesUsed"), quote.bonuses?.used ?? "0"],
    [t("certificateUsed"), quote.certificate?.used ?? "0"],
  ].filter((row): row is [string, string] => comparePrices(row[1] ?? "0", "0") > 0);

  return (
    <aside className="cel tint-cobalt tint-field sticky top-28 space-y-4 p-6">
      <dl className="space-y-2 font-bold">
        <div className="flex justify-between gap-4">
          <dt>{t("subtotal")}</dt>
          <dd className="whitespace-nowrap">{formatPrice(quote.subtotal)}</dd>
        </div>
        {discounts.map(([label, amount]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt>{label}</dt>
            <dd className="whitespace-nowrap">-{formatPrice(amount)}</dd>
          </div>
        ))}
      </dl>
      <div className="border-paper flex items-end justify-between border-t-2 pt-4">
        <span className="font-extrabold">{t("total")}</span>
        <span key={quote.total} className="pop display text-sun text-5xl">
          {formatPrice(quote.total)}
        </span>
      </div>
      {comparePrices(quote.earns, "0") > 0 && (
        <p className="font-bold">
          {t(guest ? "earnsGuest" : "earns", { amount: formatAmount(quote.earns) })}
        </p>
      )}
      <TransitionLink href="/checkout" transitionLabel="レジ" className="btn btn-sun w-full">
        {t("checkout")}
      </TransitionLink>
    </aside>
  );
}

export function CartView() {
  const t = useTranslations("cart");
  const product = useTranslations("product");
  const locale = useLocale();
  const items = useCart();
  const offers = useCartOffers();
  const user = useSession();
  const person = user === undefined ? undefined : (user?.id ?? null);
  const [priced, setPriced] = useState<Priced | null>(null);
  const [failure, setFailure] = useState<QuoteFailure | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (items.length === 0 || person === undefined) return;
    let active = true;
    askForQuote(items, offers, locale).then(
      (quote) => {
        if (!active) return;
        if (lostSession(quote, person)) {
          endSession();
          return;
        }
        setPriced({ quote, offers, person });
        setFailure(null);
        keepOnly(quote.lines.map((line) => line.variantId));
        for (const line of quote.lines) {
          const wanted = items.find((item) => item.variantId === line.variantId)?.quantity ?? 0;
          if (wanted > line.quantity && line.quantity > 0) setQuantity(line.variantId, line.quantity);
        }
      },
      (error: unknown) => {
        if (!active) return;
        if (statusOf(error) === 401 && person !== null) endSession();
        else setFailure(quoteFailure(statusOf(error), offers));
      },
    );
    return () => {
      active = false;
    };
  }, [items, offers, person, locale, attempt]);

  if (items.length === 0) return <Empty />;

  if (failure) {
    return (
      <div role="alert" className="flex flex-col items-center gap-4 py-16 text-center">
        <p className="max-w-md font-extrabold">
          {t(failure === "failed" ? "error" : `quoteFailure.${failure}`)}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => setAttempt((value) => value + 1)} className="btn btn-sun">
            {t("retry")}
          </button>
          {hasOffers(offers) && (
            <button type="button" onClick={clearCartOffers} className="btn btn-paper">
              {t("withoutOffers")}
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!priced || priced.person !== person) {
    return (
      <div className="space-y-3" aria-busy="true">
        {items.map((item) => (
          <div key={item.variantId} className="rounded-cel bg-mist h-28 animate-pulse" />
        ))}
      </div>
    );
  }

  const { quote } = priced;

  return (
    <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr] lg:items-start">
      <div className="space-y-8">
        <ul className="space-y-3">
          {quote.lines.map((line) => (
            <li key={line.variantId} className="rise cel bg-paper flex gap-3 p-3 sm:gap-5 sm:p-4">
              <TransitionLink
                href={`/product/${line.slug}`}
                className="bg-mist relative size-24 shrink-0 overflow-hidden rounded-xl sm:size-28"
                aria-label={line.name}
              >
                {line.imageUrl && (
                  <StoreImage src={line.imageUrl} alt="" fill sizes="7rem" className="object-contain p-1.5" />
                )}
              </TransitionLink>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="line-clamp-2 font-extrabold">{line.name}</p>
                <p className="text-ink-soft text-sm font-bold">
                  {[line.variantName, formatPrice(line.unitPrice)].filter(Boolean).join(" · ")}
                </p>
                {line.campaign && (
                  <p className="text-sakura-deep dark:text-sakura text-sm font-bold">
                    {t("campaignLine", { name: line.campaign, amount: formatPrice(line.discount) })}
                  </p>
                )}
                {line.quantity >= line.availableQuantity && line.availableQuantity > 0 && (
                  <p className="text-sakura-deep dark:text-sakura text-xs font-bold">{t("capped")}</p>
                )}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
                  <div className="border-ink flex h-10 items-center rounded-full border-2">
                    <button
                      type="button"
                      onClick={() => setQuantity(line.variantId, line.quantity - 1)}
                      disabled={line.quantity <= 1}
                      aria-label={product("decrease")}
                      className="grid h-full w-10 cursor-pointer place-items-center disabled:opacity-30"
                    >
                      <Minus size={16} />
                    </button>
                    <output className="w-7 text-center text-sm font-extrabold">{line.quantity}</output>
                    <button
                      type="button"
                      onClick={() => setQuantity(line.variantId, line.quantity + 1)}
                      disabled={line.quantity >= line.availableQuantity}
                      aria-label={product("increase")}
                      className="grid h-full w-10 cursor-pointer place-items-center disabled:opacity-30"
                    >
                      <Add size={16} />
                    </button>
                  </div>
                  <p className="display text-2xl whitespace-nowrap sm:text-3xl">{formatPrice(line.lineTotal)}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQuantity(line.variantId, 0)}
                aria-label={t("remove")}
                className="hover:bg-sakura grid size-10 shrink-0 cursor-pointer place-items-center rounded-full transition-colors"
              >
                <Trash size={20} />
              </button>
            </li>
          ))}
        </ul>
        <CartOffersPanel key={person ?? "guest"} quote={quote} priced={priced.offers} offers={offers} />
      </div>
      <Summary quote={quote} guest={!user} />
    </div>
  );
}
