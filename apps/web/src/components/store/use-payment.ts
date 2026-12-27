import { useLocale } from "next-intl";
import { useCallback } from "react";

import { request } from "@/lib/backend";

const providerTimeout = 45_000;

export function usePayment() {
  const locale = useLocale();
  return useCallback(
    async (orderId: string) => {
      const { url } = await request<{ url: string }>(`/api/backend/me/orders/${orderId}/payment`, {
        method: "POST",
        locale,
        timeout: providerTimeout,
      });
      window.location.assign(url);
    },
    [locale],
  );
}
