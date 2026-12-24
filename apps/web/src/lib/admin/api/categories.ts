import type { AdminCategory, CategoryPayload } from "../types";
import { adminApi } from "./base-api";

export const categoriesApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getCategories: build.query<AdminCategory[], void>({
      query: () => "admin/categories",
      providesTags: ["Category"],
    }),
    createCategory: build.mutation<AdminCategory, CategoryPayload>({
      query: (body) => ({ url: "admin/categories", method: "POST", body }),
      invalidatesTags: ["Category", "Product", "Dashboard"],
    }),
    updateCategory: build.mutation<AdminCategory, { id: string; body: CategoryPayload }>({
      query: ({ id, body }) => ({ url: `admin/categories/${encodeURIComponent(id)}`, method: "PUT", body }),
      invalidatesTags: ["Category", "Product", "Dashboard"],
    }),
    deleteCategory: build.mutation<null, string>({
      query: (id) => ({ url: `admin/categories/${encodeURIComponent(id)}`, method: "DELETE" }),
      invalidatesTags: ["Category", "Product", "Dashboard"],
    }),
  }),
});

export const {
  useGetCategoriesQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
} = categoriesApi;
