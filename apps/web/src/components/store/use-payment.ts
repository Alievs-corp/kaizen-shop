import { useLocale } from "next-intl";
import { useCallback } from "react";

import { request } from "@/lib/backend";

const providerTimeout = 45_000;

export type CertificateRequest = { requestId: string; amount: string; validMonths: number | null };

function useProvider() {
  const locale = useLocale();
  return useCallback(
    async (path: string, body?: CertificateRequest) => {
      const { url } = await request<{ url: string }>(`/api/backend/me/${path}`, {
        method: "POST",
        body,
        locale,
        timeout: providerTimeout,
      });
      window.location.assign(url);
    },
    [locale],
  );
}

export function usePayment() {
  const open = useProvider();
  return useCallback((orderId: string) => open(`orders/${orderId}/payment`), [open]);
}

export function useCertificatePayment() {
  const open = useProvider();
  return useCallback((body: CertificateRequest) => open("certificates", body), [open]);
}
