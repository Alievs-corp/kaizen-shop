import type { Page, ProductRequestStatus } from "@/lib/api/types";

import { productRequestParams } from "../product-requests";
import type { AdminProductRequest, ProductRequestListArgs } from "../types";
import { adminApi } from "./base-api";

export const productRequestsApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getProductRequests: build.query<Page<AdminProductRequest>, ProductRequestListArgs>({
      query: (args) => ({ url: "admin/product-requests", params: productRequestParams(args) }),
      providesTags: ["ProductRequest"],
    }),
    changeProductRequestStatus: build.mutation<
      AdminProductRequest,
      { id: string; status: ProductRequestStatus; productId?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `admin/product-requests/${encodeURIComponent(id)}/status`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["ProductRequest"],
    }),
  }),
});

export const { useGetProductRequestsQuery, useChangeProductRequestStatusMutation } = productRequestsApi;
