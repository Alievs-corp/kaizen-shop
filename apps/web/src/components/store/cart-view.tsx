"use client";

import { Add, Minus, Trash } from "iconsax-reactjs";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";

import { keepOnly, setQuantity, useCart } from "@/components/store/cart-store";
import { StoreImage } from "@/components/store/store-image";
import { TransitionLink } from "@/components/store/transition-link";
import type { ApiEnvelope, CartItemInput, CartQuote } from "@/lib/api/types";
import { formatPrice } from "@/lib/money";

type State = { status: "loading" | "ready" | "error"; quote: CartQuote | null };

async function fetchQuote(items: CartItemInput[], locale: string, signal: AbortSignal) {
  const response = await fetch("/api/cart/quote", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept-Language": locale },
    body: JSON.stringify({ items }),
    signal,
  });
  const envelope = (await response.json()) as ApiEnvelope<CartQuote>;
  if (!response.ok || !envelope.success) throw new Error(envelope.message);
  return envelope.data;
}

function Empty() {
  const t = useTranslations("cart");
  return (
    <div className="flex flex-col items-center gap-4 py-12 text-center">
      <Image src="/brand/mascot.webp" alt="" width={150} height={304} className="float" />
      <p className="display text-4xl">{t("empty")}</p>
      <p className="max-w-sm font-medium text-ink-soft">{t("emptyText")}</p>
      <TransitionLink href="/catalog" className="btn btn-sun" transitionLabel="カタログ">
        {t("toCatalog")}
      </TransitionLink>
    </div>
  );
}

export function CartView() {
  const t = useTranslations("cart");
  const product = useTranslations("product");
  const locale = useLocale();
  const items = useCart();
  const [state, setState] = useState<State>({ status: "loading", quote: null });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    if (items.length === 0) return;
    const controller = new AbortController();
    fetchQuote(items, locale, controller.signal)
      .then((quote) => {
        setState({ status: "ready", quote });
        keepOnly(quote.lines.map((line) => line.variantId));
        for (const line of quote.lines) {
          const wanted = items.find((item) => item.variantId === line.variantId)?.quantity ?? 0;
          if (wanted > line.quantity && line.quantity > 0) setQuantity(line.variantId, line.quantity);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setState((previous) => ({ status: "error", quote: previous.quote }));
      });
    return () => controller.abort();
  }, [items, locale, attempt]);

  if (items.length === 0) return <Empty />;

  if (state.status === "error") {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <p className="font-extrabold">{t("error")}</p>
        <button type="button" onClick={retry} className="btn btn-sun">
          {t("retry")}
        </button>
      </div>
    );
  }

  if (!state.quote) {
    return (
      <div className="space-y-3" aria-busy="true">
        {items.map((item) => (
          <div key={item.variantId} className="h-28 animate-pulse rounded-cel bg-mist" />
        ))}
      </div>
    );
  }

  const quote = state.quote;

  return (
    <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr] lg:items-start">
      <ul className="space-y-3">
        {quote.lines.map((line) => (
          <li key={line.variantId} className="rise cel flex gap-3 bg-paper p-3 sm:gap-5 sm:p-4">
            <TransitionLink
              href={`/product/${line.slug}`}
              className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-mist sm:size-28"
              aria-label={line.name}
            >
              {line.imageUrl && <StoreImage src={line.imageUrl} alt="" fill sizes="7rem" className="object-contain p-1.5" />}
            </TransitionLink>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="line-clamp-2 font-extrabold">{line.name}</p>
              <p className="text-sm font-bold text-ink-soft">
                {[line.variantName, formatPrice(line.unitPrice)].filter(Boolean).join(" · ")}
              </p>
              {line.quantity >= line.availableQuantity && line.availableQuantity > 0 && (
                <p className="text-xs font-bold text-sakura-deep">{t("capped")}</p>
              )}
              <div className="mt-auto flex items-center justify-between gap-2">
                <div className="flex h-10 items-center rounded-full border-2 border-ink">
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
                <p className="display text-2xl sm:text-3xl">{formatPrice(line.lineTotal)}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setQuantity(line.variantId, 0)}
              aria-label={t("remove")}
              className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full transition-colors hover:bg-sakura"
            >
              <Trash size={20} />
            </button>
          </li>
        ))}
      </ul>
      <aside className="cel tint-cobalt tint-field sticky top-28 space-y-4 p-6">
        <div className="flex justify-between font-bold">
          <span>{t("subtotal")}</span>
          <span>{formatPrice(quote.subtotal)}</span>
        </div>
        <div className="flex items-end justify-between border-t-2 border-paper pt-4">
          <span className="font-extrabold">{t("total")}</span>
          <span key={quote.total} className="pop display text-5xl text-sun">
            {formatPrice(quote.total)}
          </span>
        </div>
        <button type="button" disabled className="btn w-full">
          {t("checkout")}
        </button>
        <p className="text-sm font-medium">{t("checkoutSoon")}</p>
      </aside>
    </div>
  );
}
