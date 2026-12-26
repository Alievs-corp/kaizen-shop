import type { Page } from "@/lib/api/types";

import { accountParams, type CustomerDetail, type CustomerListArgs, type CustomerRow } from "../accounts";
import { adminApi } from "./base-api";

export const customersApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getCustomers: build.query<Page<CustomerRow>, CustomerListArgs>({
      query: (args) => ({ url: "admin/customers", params: accountParams(args) }),
      providesTags: ["Customer"],
    }),
    getCustomer: build.query<CustomerDetail, string>({
      query: (id) => `admin/customers/${encodeURIComponent(id)}`,
      providesTags: ["Customer"],
    }),
  }),
});

export const { useGetCustomersQuery, useGetCustomerQuery } = customersApi;
