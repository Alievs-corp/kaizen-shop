"use client";

import { useTranslations } from "next-intl";

import { formatPrice, comparePrices } from "@/lib/money";
import { shownDiscounts } from "@/lib/orders";

export type Totals = {
  subtotal: string;
  campaignDiscount: string;
  promoDiscount: string;
  bonusesUsed: string;
  certificateUsed: string;
  deliveryFee: string | null;
  total: string;
};

export function OrderTotals({ totals }: { totals: Totals }) {
  const t = useTranslations("checkout");
  const cart = useTranslations("cart");
  const { deliveryFee } = totals;
  return (
    <>
      <dl className="space-y-2 font-bold">
        <div className="flex justify-between gap-4">
          <dt>{cart("subtotal")}</dt>
          <dd className="whitespace-nowrap">{formatPrice(totals.subtotal)}</dd>
        </div>
        {shownDiscounts(totals).map(({ key, amount }) => (
          <div key={key} className="flex justify-between gap-4">
            <dt>{cart(key)}</dt>
            <dd className="whitespace-nowrap">-{formatPrice(amount)}</dd>
          </div>
        ))}
        {deliveryFee !== null && (
          <div className="flex justify-between gap-4">
            <dt>{t("delivery")}</dt>
            <dd className="whitespace-nowrap">
              {comparePrices(deliveryFee, "0") > 0 ? formatPrice(deliveryFee) : t("free")}
            </dd>
          </div>
        )}
      </dl>
      <div className="flex items-end justify-between gap-4 border-t-2 border-current pt-4">
        <span className="font-extrabold">{cart("total")}</span>
        <span key={totals.total} className="pop display text-5xl">
          {formatPrice(totals.total)}
        </span>
      </div>
    </>
  );
}
