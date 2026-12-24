"use client";

import { Add, Bag2, Minus, TickCircle } from "iconsax-reactjs";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";

import { addToCart } from "@/components/store/cart-store";
import { flyToCart } from "@/components/store/fly-to-cart";
import { TransitionLink } from "@/components/store/transition-link";
import type { ProductVariant } from "@/lib/api/types";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";

export function AddToCart({ variants, imageUrl }: { variants: ProductVariant[]; imageUrl: string | null }) {
  const t = useTranslations("product");
  const available = variants.find((variant) => variant.stock > 0) ?? variants[0];
  const [variantId, setVariantId] = useState(available?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const reset = useRef(0);
  const variant = variants.find((item) => item.id === variantId) ?? available;
  if (!variant) return null;

  const soldOut = variant.stock <= 0;
  const limit = Math.max(1, Math.min(variant.stock, 99));
  const hasChoice = variants.length > 1;

  function add() {
    if (!variant) return;
    addToCart(variant.id, quantity);
    flyToCart(button.current, imageUrl);
    setAdded(true);
    window.clearTimeout(reset.current);
    reset.current = window.setTimeout(() => setAdded(false), 3500);
  }

  return (
    <div className="space-y-5">
      <p className="flex flex-wrap items-baseline gap-3">
        <span key={variant.id} className="rise display text-6xl">
          {formatPrice(variant.price)}
        </span>
        {variant.compareAtPrice && (
          <s className="text-lg font-bold text-ink-soft">{formatPrice(variant.compareAtPrice)}</s>
        )}
      </p>

      <p
        className={cn(
          "inline-flex items-center gap-2 rounded-full border-2 border-ink px-3 py-1 text-sm font-extrabold",
          soldOut ? "bg-mist-deep" : variant.stockStatus === "LOW_STOCK" ? "bg-sun" : "bg-mint",
        )}
      >
        {soldOut ? t("outOfStock") : variant.stockStatus === "LOW_STOCK" ? t("lowStock") : t("inStock")}
      </p>

      {hasChoice && (
        <fieldset>
          <legend className="mb-2 text-sm font-extrabold">{t("variant")}</legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((item) => (
              <label
                key={item.id}
                className={cn(
                  "grid h-12 min-w-12 cursor-pointer place-items-center rounded-full border-2 border-ink px-4 font-extrabold transition-transform duration-200 ease-pop hover:-translate-y-0.5 has-focus-visible:outline-3 has-focus-visible:outline-sakura",
                  item.id === variant.id && "bg-ink text-paper",
                  item.stock <= 0 && "opacity-45 line-through",
                )}
              >
                <input
                  type="radio"
                  name="variant"
                  value={item.id}
                  checked={item.id === variant.id}
                  onChange={() => {
                    setVariantId(item.id);
                    setQuantity(1);
                  }}
                  className="sr-only"
                />
                {item.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex h-13 items-center rounded-full border-2 border-ink" role="group" aria-label={t("quantity")}>
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            disabled={quantity <= 1 || soldOut}
            aria-label={t("decrease")}
            className="grid h-full w-12 cursor-pointer place-items-center disabled:opacity-30"
          >
            <Minus size={18} />
          </button>
          <output className="w-8 text-center font-extrabold">{quantity}</output>
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.min(limit, value + 1))}
            disabled={quantity >= limit || soldOut}
            aria-label={t("increase")}
            className="grid h-full w-12 cursor-pointer place-items-center disabled:opacity-30"
          >
            <Add size={18} />
          </button>
        </div>
        <button ref={button} type="button" onClick={add} disabled={soldOut} className="btn btn-sakura flex-1">
          {added ? <TickCircle size={22} variant="Bold" /> : <Bag2 size={22} />}
          {soldOut ? t("soldOut") : added ? t("added") : t("add")}
        </button>
      </div>

      {added && (
        <TransitionLink href="/cart" className="rise btn btn-paper w-full" transitionLabel="カート">
          {t("openCart")}
        </TransitionLink>
      )}
    </div>
  );
}
