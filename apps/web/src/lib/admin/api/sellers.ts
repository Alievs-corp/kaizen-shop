import type { Page } from "@/lib/api/types";

import { collectPages } from "../products";
import {
  sellerParams,
  type AdminSeller,
  type SellerCreate,
  type SellerListArgs,
  type SellerUpdate,
} from "../sellers";
import { adminApi } from "./base-api";
import { isAdminApiError } from "./errors";

const optionPageSize = 100;

function address(id: string): string {
  return `admin/sellers/${encodeURIComponent(id)}`;
}

export const sellersApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getSellers: build.query<Page<AdminSeller>, SellerListArgs>({
      query: (args) => ({ url: "admin/sellers", params: sellerParams(args) }),
      providesTags: ["Seller"],
    }),
    getAllSellers: build.query<AdminSeller[], void>({
      queryFn: async (_, _api, _options, request) => {
        try {
          const data = await collectPages(async (page) => {
            const sort = { id: "name", desc: false };
            const params = sellerParams({ q: "", active: "", sort, page, size: optionPageSize });
            const result = await request({ url: "admin/sellers", params });
            if (result.error) throw result.error;
            return result.data as Page<AdminSeller>;
          });
          return { data };
        } catch (error) {
          return { error: isAdminApiError(error) ? error : { status: 0, message: "", fields: {} } };
        }
      },
      providesTags: ["Seller"],
    }),
    getSeller: build.query<AdminSeller, string>({
      query: address,
      providesTags: ["Seller"],
    }),
    createSeller: build.mutation<AdminSeller, SellerCreate>({
      query: (body) => ({ url: "admin/sellers", method: "POST", body }),
      invalidatesTags: ["Seller", "Customer", "Dashboard"],
    }),
    updateSeller: build.mutation<AdminSeller, { id: string; body: SellerUpdate }>({
      query: ({ id, body }) => ({ url: address(id), method: "PUT", body }),
      invalidatesTags: ["Seller", "Product"],
    }),
  }),
});

export const {
  useGetSellersQuery,
  useGetAllSellersQuery,
  useGetSellerQuery,
  useCreateSellerMutation,
  useUpdateSellerMutation,
} = sellersApi;
