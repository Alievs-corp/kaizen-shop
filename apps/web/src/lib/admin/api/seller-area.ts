import type { Category, Franchise, Page } from "@/lib/api/types";

import {
  sellerOrderParams,
  sellerProductParams,
  type SellerOrderListArgs,
  type SellerOrderRow,
  type SellerProduct,
  type SellerProductListArgs,
  type SellerProductPayload,
  type SellerProductRow,
  type SellerProfile,
  type StockPayload,
} from "../seller-area";
import { adminApi } from "./base-api";

function address(id: string): string {
  return `seller/products/${encodeURIComponent(id)}`;
}

export const sellerAreaApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getSellerProfile: build.query<SellerProfile, void>({
      query: () => "seller/me",
    }),
    getSellerProducts: build.query<Page<SellerProductRow>, SellerProductListArgs>({
      query: (args) => ({ url: "seller/products", params: sellerProductParams(args) }),
      providesTags: ["SellerProduct"],
    }),
    getSellerProduct: build.query<SellerProduct, string>({
      query: address,
      providesTags: ["SellerProduct"],
      keepUnusedDataFor: 0,
    }),
    createSellerProduct: build.mutation<SellerProduct, SellerProductPayload>({
      query: (body) => ({ url: "seller/products", method: "POST", body }),
      invalidatesTags: ["SellerProduct"],
    }),
    updateSellerProduct: build.mutation<SellerProduct, { id: string; body: SellerProductPayload }>({
      query: ({ id, body }) => ({ url: address(id), method: "PUT", body }),
      invalidatesTags: ["SellerProduct"],
    }),
    updateSellerStock: build.mutation<SellerProduct, { id: string; body: StockPayload }>({
      query: ({ id, body }) => ({ url: `${address(id)}/stock`, method: "PATCH", body }),
      invalidatesTags: ["SellerProduct"],
    }),
    getSellerOrders: build.query<Page<SellerOrderRow>, SellerOrderListArgs>({
      query: (args) => ({ url: "seller/orders", params: sellerOrderParams(args) }),
    }),
    getPublicCategories: build.query<Category[], void>({
      query: () => "categories",
    }),
    getPublicFranchises: build.query<Franchise[], void>({
      query: () => "franchises",
    }),
  }),
});

export const {
  useGetSellerProfileQuery,
  useGetSellerProductsQuery,
  useGetSellerProductQuery,
  useCreateSellerProductMutation,
  useUpdateSellerProductMutation,
  useUpdateSellerStockMutation,
  useGetSellerOrdersQuery,
  useGetPublicCategoriesQuery,
  useGetPublicFranchisesQuery,
} = sellerAreaApi;
