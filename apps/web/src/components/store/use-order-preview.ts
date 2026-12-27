import { useLocale } from "next-intl";
import { useCallback, useEffect, useState } from "react";

import { endSession } from "@/components/store/session-store";
import type { CartItemInput, OrderPreview } from "@/lib/api/types";
import { request, statusOf } from "@/lib/backend";
import type { CartOffers } from "@/lib/cart-offers";
import { previewBody, type CheckoutValues } from "@/lib/checkout";

type Loaded = { key: string; preview: OrderPreview | null };

export function useOrderPreview(items: CartItemInput[], offers: CartOffers, values: CheckoutValues) {
  const locale = useLocale();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [attempt, setAttempt] = useState(0);
  const body = JSON.stringify(previewBody(items, offers, values));
  const key = `${attempt}:${body}`;
  const empty = items.length === 0;

  useEffect(() => {
    if (empty) return;
    let active = true;
    request<OrderPreview>("/api/backend/orders/preview", {
      method: "POST",
      body: JSON.parse(body) as unknown,
      locale,
    }).then(
      (preview) => {
        if (active) setLoaded({ key, preview });
      },
      (error: unknown) => {
        if (!active) return;
        if (statusOf(error) === 401) endSession();
        else setLoaded({ key, preview: null });
      },
    );
    return () => {
      active = false;
    };
  }, [body, key, empty, locale]);

  const settled = loaded?.key === key;
  return {
    shown: loaded?.preview ?? null,
    current: settled ? loaded.preview : null,
    failed: settled && loaded.preview === null,
    refresh: useCallback(() => setAttempt((value) => value + 1), []),
  };
}
