import type { AdminBranch, BranchPayload } from "../types";
import { adminApi } from "./base-api";

export const branchesApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getBranches: build.query<AdminBranch[], void>({
      query: () => "admin/branches",
      providesTags: ["Branch"],
    }),
    createBranch: build.mutation<AdminBranch, BranchPayload>({
      query: (body) => ({ url: "admin/branches", method: "POST", body }),
      invalidatesTags: ["Branch"],
    }),
    updateBranch: build.mutation<AdminBranch, { id: string; body: BranchPayload }>({
      query: ({ id, body }) => ({ url: `admin/branches/${encodeURIComponent(id)}`, method: "PUT", body }),
      invalidatesTags: ["Branch"],
    }),
    deleteBranch: build.mutation<null, string>({
      query: (id) => ({ url: `admin/branches/${encodeURIComponent(id)}`, method: "DELETE" }),
      invalidatesTags: ["Branch"],
    }),
  }),
});

export const { useGetBranchesQuery, useCreateBranchMutation, useUpdateBranchMutation, useDeleteBranchMutation } =
  branchesApi;
