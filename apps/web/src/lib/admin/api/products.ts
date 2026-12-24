import type { Page } from "@/lib/api/types";

import { productParams } from "../products";
import type { AdminProductRow, ProductListArgs } from "../types";
import { adminApi } from "./base-api";

export const productsApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getProducts: build.query<Page<AdminProductRow>, ProductListArgs>({
      query: (args) => ({ url: "admin/products", params: productParams(args) }),
      providesTags: ["Product"],
    }),
  }),
});

export const { useGetProductsQuery } = productsApi;
