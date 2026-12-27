import type { Branch, OrderStatus, Page } from "@/lib/api/types";

import type { AdminDeliveryZone, DeliveryZonePayload } from "../delivery-zones";
import {
  orderParams,
  type AdminOrder,
  type AdminOrderRow,
  type OrderListArgs,
  type OrderPayments,
  type RefundPayload,
} from "../orders";
import { adminApi } from "./base-api";

function order(id: string): string {
  return `admin/orders/${encodeURIComponent(id)}`;
}

function zone(id: string): string {
  return `admin/delivery-zones/${encodeURIComponent(id)}`;
}

export const ordersApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getOrders: build.query<Page<AdminOrderRow>, OrderListArgs>({
      query: (args) => ({ url: "admin/orders", params: orderParams(args) }),
      providesTags: ["Order"],
    }),
    getOrder: build.query<AdminOrder, string>({
      query: order,
      providesTags: ["Order"],
    }),
    getOrderPayments: build.query<OrderPayments, string>({
      query: (id) => `${order(id)}/payments`,
      providesTags: ["Order"],
    }),
    changeOrderStatus: build.mutation<AdminOrder, { id: string; status: OrderStatus; note: string }>({
      query: ({ id, status, note }) => ({
        url: `${order(id)}/status`,
        method: "PATCH",
        body: { status, note: note.trim() || null },
      }),
      invalidatesTags: ["Order", "BonusAccount"],
    }),
    refundOrder: build.mutation<OrderPayments, { id: string; body: RefundPayload }>({
      query: ({ id, body }) => ({ url: `${order(id)}/refunds`, method: "POST", body, timeout: 45_000 }),
      invalidatesTags: ["Order", "BonusAccount", "Certificate", "Product"],
    }),
    getPickupBranches: build.query<Branch[], void>({
      query: () => "branches",
      providesTags: ["Branch"],
    }),
    getDeliveryZones: build.query<AdminDeliveryZone[], void>({
      query: () => "admin/delivery-zones",
      providesTags: ["DeliveryZone"],
    }),
    createDeliveryZone: build.mutation<AdminDeliveryZone, DeliveryZonePayload>({
      query: (body) => ({ url: "admin/delivery-zones", method: "POST", body }),
      invalidatesTags: ["DeliveryZone"],
    }),
    updateDeliveryZone: build.mutation<AdminDeliveryZone, { id: string; body: DeliveryZonePayload }>({
      query: ({ id, body }) => ({ url: zone(id), method: "PUT", body }),
      invalidatesTags: ["DeliveryZone"],
    }),
    deleteDeliveryZone: build.mutation<null, string>({
      query: (id) => ({ url: zone(id), method: "DELETE" }),
      invalidatesTags: ["DeliveryZone"],
    }),
  }),
});

export const {
  useGetOrdersQuery,
  useGetOrderQuery,
  useGetOrderPaymentsQuery,
  useChangeOrderStatusMutation,
  useRefundOrderMutation,
  useGetPickupBranchesQuery,
  useGetDeliveryZonesQuery,
  useCreateDeliveryZoneMutation,
  useUpdateDeliveryZoneMutation,
  useDeleteDeliveryZoneMutation,
} = ordersApi;
