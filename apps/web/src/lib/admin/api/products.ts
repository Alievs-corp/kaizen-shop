import type { Page } from "@/lib/api/types";

import { productParams } from "../products";
import type {
  AdminProduct,
  AdminProductRow,
  BulkPayload,
  BulkResult,
  ProductListArgs,
  ProductPayload,
  ProductStatus,
} from "../types";
import { adminApi } from "./base-api";

function address(id: string): string {
  return `admin/products/${encodeURIComponent(id)}`;
}

export const productsApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getProducts: build.query<Page<AdminProductRow>, ProductListArgs>({
      query: (args) => ({ url: "admin/products", params: productParams(args) }),
      providesTags: ["Product"],
    }),
    getProduct: build.query<AdminProduct, string>({
      query: address,
      providesTags: ["Product"],
      keepUnusedDataFor: 0,
    }),
    createProduct: build.mutation<AdminProduct, ProductPayload>({
      query: (body) => ({ url: "admin/products", method: "POST", body }),
      invalidatesTags: ["Product", "Category", "Franchise", "Dashboard"],
    }),
    updateProduct: build.mutation<AdminProduct, { id: string; body: ProductPayload }>({
      query: ({ id, body }) => ({ url: address(id), method: "PUT", body }),
      invalidatesTags: ["Product", "Category", "Franchise", "Dashboard"],
    }),
    changeProductStatus: build.mutation<AdminProduct, { id: string; status: ProductStatus }>({
      query: ({ id, status }) => ({ url: `${address(id)}/status`, method: "PATCH", body: { status } }),
      invalidatesTags: ["Product", "Dashboard"],
    }),
    updateProducts: build.mutation<BulkResult, BulkPayload>({
      query: (body) => ({ url: "admin/products/bulk", method: "POST", body }),
      invalidatesTags: ["Product", "Dashboard"],
    }),
  }),
});

export const {
  useGetProductsQuery,
  useGetProductQuery,
  useLazyGetProductQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useChangeProductStatusMutation,
  useUpdateProductsMutation,
} = productsApi;
