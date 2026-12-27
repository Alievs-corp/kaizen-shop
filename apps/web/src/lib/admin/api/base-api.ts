import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs } from "@reduxjs/toolkit/query/react";

import { loginUrl } from "../auth";
import { createSerialQueue } from "../serial-queue";
import { readEnvelope, type AdminApiError } from "./errors";

const fetchBackend = fetchBaseQuery({
  baseUrl: "/api/backend",
  timeout: 20_000,
  prepareHeaders: (headers) => {
    headers.set("Accept-Language", "az");
    return headers;
  },
  responseHandler: (response) => response.json().catch(() => null),
});

const runInTurn = createSerialQueue();

const baseQuery: BaseQueryFn<string | FetchArgs, unknown, AdminApiError> = async (args, api, extraOptions) => {
  const result = await runInTurn(() => fetchBackend(args, api, extraOptions));
  const outcome = readEnvelope(
    result.meta?.response?.status ?? 0,
    result.error ? result.error.data : result.data,
  );
  if ("error" in outcome && outcome.error.status === 401) {
    window.location.assign(loginUrl(window.location.pathname + window.location.search));
  }
  return outcome;
};

export const adminApi = createApi({
  reducerPath: "adminApi",
  baseQuery,
  tagTypes: [
    "Category",
    "Product",
    "Dashboard",
    "Franchise",
    "Branch",
    "Settings",
    "MysteryBox",
    "Event",
    "Giveaway",
    "GiveawayEntries",
    "Quest",
    "QuestSubmission",
    "News",
    "ProductRequest",
    "Review",
    "Conversation",
    "ConversationMessage",
    "Faq",
    "Broadcast",
    "Staff",
    "Seller",
    "SellerProduct",
    "SellerMoney",
    "Commission",
    "Customer",
    "LoyaltyRules",
    "BonusAccount",
    "Campaign",
    "PromoCode",
    "Certificate",
    "CertificateSales",
    "Order",
    "DeliveryZone",
    "Analytics",
  ],
  endpoints: () => ({}),
});
