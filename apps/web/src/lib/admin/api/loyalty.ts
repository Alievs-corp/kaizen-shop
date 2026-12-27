import type { BonusStanding, LoyaltyProgramme, Page } from "@/lib/api/types";

import type { PagedQuery } from "../list";
import { bonusAccountParams, type Adjustment, type AdminBonusEntry, type BonusAccount } from "../loyalty";
import { adminApi } from "./base-api";

const root = "admin/loyalty";

function account(userId: string): string {
  return `${root}/accounts/${encodeURIComponent(userId)}`;
}

export const loyaltyApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getLoyaltyRules: build.query<LoyaltyProgramme, void>({
      query: () => `${root}/rules`,
      providesTags: ["LoyaltyRules"],
    }),
    updateLoyaltyRules: build.mutation<LoyaltyProgramme, LoyaltyProgramme>({
      query: (body) => ({ url: `${root}/rules`, method: "PUT", body }),
      invalidatesTags: ["LoyaltyRules", "BonusAccount"],
    }),
    getBonusAccounts: build.query<Page<BonusAccount>, PagedQuery>({
      query: (args) => ({ url: `${root}/accounts`, params: bonusAccountParams(args) }),
      providesTags: ["BonusAccount"],
    }),
    getBonusEntries: build.query<Page<AdminBonusEntry>, { userId: string; page: number; size: number }>({
      query: ({ userId, page, size }) => ({ url: `${account(userId)}/entries`, params: { page, size } }),
      providesTags: ["BonusAccount"],
    }),
    adjustBonuses: build.mutation<BonusStanding, { userId: string; body: Adjustment }>({
      query: ({ userId, body }) => ({ url: `${account(userId)}/adjustments`, method: "POST", body }),
      invalidatesTags: ["BonusAccount"],
    }),
  }),
});

export const {
  useGetLoyaltyRulesQuery,
  useUpdateLoyaltyRulesMutation,
  useGetBonusAccountsQuery,
  useGetBonusEntriesQuery,
  useAdjustBonusesMutation,
} = loyaltyApi;
