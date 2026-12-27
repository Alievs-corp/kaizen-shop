import type { Page } from "@/lib/api/types";

import type { CommissionRates } from "../commission";
import {
  sellerEntryParams,
  sellerMoneyPath,
  type Payout,
  type SellerAccount,
  type SellerEntry,
  type SellerEntryArgs,
  type SellerStatistics,
  type SellerStatisticsArgs,
} from "../seller-money";
import { adminApi } from "./base-api";

export const sellerMoneyApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getSellerAccount: build.query<SellerAccount, string | null>({
      query: (sellerId) => `${sellerMoneyPath(sellerId)}/account`,
      providesTags: ["SellerMoney"],
    }),
    getSellerEntries: build.query<Page<SellerEntry>, SellerEntryArgs>({
      query: ({ sellerId, ...args }) => ({
        url: `${sellerMoneyPath(sellerId)}/entries`,
        params: sellerEntryParams(args),
      }),
      providesTags: ["SellerMoney"],
    }),
    getSellerStatistics: build.query<SellerStatistics, SellerStatisticsArgs>({
      query: ({ sellerId, from, to }) => ({
        url: `${sellerMoneyPath(sellerId)}/statistics`,
        params: { from, to },
      }),
    }),
    payOutSeller: build.mutation<SellerAccount, { sellerId: string; body: Payout }>({
      query: ({ sellerId, body }) => ({ url: `${sellerMoneyPath(sellerId)}/payouts`, method: "POST", body }),
      invalidatesTags: ["SellerMoney", "Seller"],
    }),
    cancelSellerPayout: build.mutation<SellerAccount, { sellerId: string; payoutId: string }>({
      query: ({ sellerId, payoutId }) => ({
        url: `${sellerMoneyPath(sellerId)}/payouts/${encodeURIComponent(payoutId)}/cancel`,
        method: "POST",
      }),
      invalidatesTags: ["SellerMoney", "Seller"],
    }),
    getCommission: build.query<CommissionRates, void>({
      query: () => "admin/commission",
      providesTags: ["Commission"],
    }),
    updateCommission: build.mutation<CommissionRates, CommissionRates>({
      query: (body) => ({ url: "admin/commission", method: "PUT", body }),
      invalidatesTags: ["Commission"],
    }),
  }),
});

export const {
  useGetSellerAccountQuery,
  useGetSellerEntriesQuery,
  useGetSellerStatisticsQuery,
  usePayOutSellerMutation,
  useCancelSellerPayoutMutation,
  useGetCommissionQuery,
  useUpdateCommissionMutation,
} = sellerMoneyApi;
