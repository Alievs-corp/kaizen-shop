import type { AdminFranchise, FranchisePayload } from "../types";
import { adminApi } from "./base-api";

export const franchisesApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getFranchises: build.query<AdminFranchise[], void>({
      query: () => "admin/franchises",
      providesTags: ["Franchise"],
    }),
    createFranchise: build.mutation<AdminFranchise, FranchisePayload>({
      query: (body) => ({ url: "admin/franchises", method: "POST", body }),
      invalidatesTags: ["Franchise", "Dashboard"],
    }),
    updateFranchise: build.mutation<AdminFranchise, { id: string; body: FranchisePayload }>({
      query: ({ id, body }) => ({ url: `admin/franchises/${encodeURIComponent(id)}`, method: "PUT", body }),
      invalidatesTags: ["Franchise", "Product"],
    }),
    deleteFranchise: build.mutation<null, string>({
      query: (id) => ({ url: `admin/franchises/${encodeURIComponent(id)}`, method: "DELETE" }),
      invalidatesTags: ["Franchise", "Dashboard"],
    }),
  }),
});

export const {
  useGetFranchisesQuery,
  useCreateFranchiseMutation,
  useUpdateFranchiseMutation,
  useDeleteFranchiseMutation,
} = franchisesApi;
