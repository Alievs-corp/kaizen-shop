import type { Category, Franchise, NamedRef, Page, ProductSummary } from "@/lib/api/types";

import type {
  CertificateBuy,
  CertificateRefundPayload,
  CertificateSales,
  CertificateSalesPayload,
} from "../certificate-sales";
import {
  certificateParams,
  promoCodeParams,
  type AdminCampaign,
  type AdminCertificate,
  type AdminCertificateEntry,
  type AdminPromoCode,
  type CampaignPayload,
  type CertificateListArgs,
  type CertificatePayload,
  type IssuedCertificate,
  type PromoCodeListArgs,
  type PromoCodePayload,
  type TargetScope,
} from "../promotions";
import { adminApi } from "./base-api";

const productsPerCall = 100;

function campaign(id: string): string {
  return `admin/campaigns/${encodeURIComponent(id)}`;
}

function promoCode(id: string): string {
  return `admin/promo-codes/${encodeURIComponent(id)}`;
}

function certificate(id: string): string {
  return `admin/certificates/${encodeURIComponent(id)}`;
}

function namesOf(items: readonly Pick<NamedRef, "id" | "name">[]): Record<string, string> {
  return Object.fromEntries(items.map(({ id, name }) => [id, name]));
}

export const promotionsApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getCampaigns: build.query<AdminCampaign[], void>({
      query: () => "admin/campaigns",
      providesTags: ["Campaign"],
    }),
    createCampaign: build.mutation<AdminCampaign, CampaignPayload>({
      query: (body) => ({ url: "admin/campaigns", method: "POST", body }),
      invalidatesTags: ["Campaign"],
    }),
    updateCampaign: build.mutation<AdminCampaign, { id: string; body: CampaignPayload }>({
      query: ({ id, body }) => ({ url: campaign(id), method: "PUT", body }),
      invalidatesTags: ["Campaign"],
    }),
    deleteCampaign: build.mutation<null, string>({
      query: (id) => ({ url: campaign(id), method: "DELETE" }),
      invalidatesTags: ["Campaign"],
    }),
    getTargetNames: build.query<Record<string, string>, { scope: TargetScope; ids: string[] }>({
      queryFn: async ({ scope, ids }, _api, _options, load) => {
        if (scope !== "PRODUCT") {
          const { data, error } = await load(scope === "CATEGORY" ? "categories" : "franchises");
          return error ? { error } : { data: namesOf(data as (Category | Franchise)[]) };
        }
        const names: Record<string, string> = {};
        for (let start = 0; start < ids.length; start += productsPerCall) {
          const part = ids.slice(start, start + productsPerCall);
          const { data, error } = await load({
            url: "products",
            params: { ids: part.join(","), size: productsPerCall },
          });
          if (error) return { error };
          Object.assign(names, namesOf((data as Page<ProductSummary>).content));
        }
        return { data: names };
      },
      providesTags: ["Category", "Franchise", "Product"],
    }),
    getPromoCodes: build.query<Page<AdminPromoCode>, PromoCodeListArgs>({
      query: (args) => ({ url: "admin/promo-codes", params: promoCodeParams(args) }),
      providesTags: ["PromoCode"],
    }),
    createPromoCode: build.mutation<AdminPromoCode, PromoCodePayload>({
      query: (body) => ({ url: "admin/promo-codes", method: "POST", body }),
      invalidatesTags: ["PromoCode"],
    }),
    updatePromoCode: build.mutation<AdminPromoCode, { id: string; body: PromoCodePayload }>({
      query: ({ id, body }) => ({ url: promoCode(id), method: "PUT", body }),
      invalidatesTags: ["PromoCode"],
    }),
    deletePromoCode: build.mutation<null, string>({
      query: (id) => ({ url: promoCode(id), method: "DELETE" }),
      invalidatesTags: ["PromoCode"],
    }),
    getCertificates: build.query<Page<AdminCertificate>, CertificateListArgs>({
      query: (args) => ({ url: "admin/certificates", params: certificateParams(args) }),
      providesTags: ["Certificate"],
    }),
    getCertificateEntries: build.query<AdminCertificateEntry[], string>({
      query: (id) => `${certificate(id)}/entries`,
      providesTags: ["Certificate"],
    }),
    issueCertificate: build.mutation<IssuedCertificate, CertificatePayload>({
      query: (body) => ({ url: "admin/certificates", method: "POST", body }),
      invalidatesTags: ["Certificate"],
    }),
    getCertificatePurchase: build.query<CertificateBuy | null, string>({
      query: (id) => `${certificate(id)}/purchase`,
      providesTags: ["Certificate"],
    }),
    refundCertificate: build.mutation<CertificateBuy, { id: string; body: CertificateRefundPayload }>({
      query: ({ id, body }) => ({ url: `${certificate(id)}/refund`, method: "POST", body, timeout: 45_000 }),
      invalidatesTags: ["Certificate"],
    }),
    getCertificateSales: build.query<CertificateSales, void>({
      query: () => "admin/certificate-sales",
      providesTags: ["CertificateSales"],
    }),
    updateCertificateSales: build.mutation<CertificateSales, CertificateSalesPayload>({
      query: (body) => ({ url: "admin/certificate-sales", method: "PUT", body }),
      invalidatesTags: ["CertificateSales"],
    }),
    changeCertificateStatus: build.mutation<AdminCertificate, { id: string; active: boolean }>({
      query: ({ id, active }) => ({ url: `${certificate(id)}/status`, method: "PATCH", body: { active } }),
      invalidatesTags: ["Certificate"],
    }),
    changeCertificateExpiry: build.mutation<AdminCertificate, { id: string; expiresAt: string | null }>({
      query: ({ id, expiresAt }) => ({ url: `${certificate(id)}/expiry`, method: "PATCH", body: { expiresAt } }),
      invalidatesTags: ["Certificate"],
    }),
  }),
});

export const {
  useGetCampaignsQuery,
  useCreateCampaignMutation,
  useUpdateCampaignMutation,
  useDeleteCampaignMutation,
  useGetTargetNamesQuery,
  useGetPromoCodesQuery,
  useCreatePromoCodeMutation,
  useUpdatePromoCodeMutation,
  useDeletePromoCodeMutation,
  useGetCertificatesQuery,
  useGetCertificateEntriesQuery,
  useIssueCertificateMutation,
  useChangeCertificateStatusMutation,
  useChangeCertificateExpiryMutation,
  useGetCertificatePurchaseQuery,
  useRefundCertificateMutation,
  useGetCertificateSalesQuery,
  useUpdateCertificateSalesMutation,
} = promotionsApi;
