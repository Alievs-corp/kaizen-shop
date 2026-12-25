import type { AdminFaqEntry, FaqPayload } from "../faq";
import { adminApi } from "./base-api";

function address(id: string): string {
  return `admin/faq/${encodeURIComponent(id)}`;
}

export const faqApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getFaq: build.query<AdminFaqEntry[], void>({
      query: () => "admin/faq",
      providesTags: ["Faq"],
    }),
    createFaq: build.mutation<AdminFaqEntry, FaqPayload>({
      query: (body) => ({ url: "admin/faq", method: "POST", body }),
      invalidatesTags: ["Faq"],
    }),
    updateFaq: build.mutation<AdminFaqEntry, { id: string; body: FaqPayload }>({
      query: ({ id, body }) => ({ url: address(id), method: "PUT", body }),
      invalidatesTags: ["Faq"],
    }),
    deleteFaq: build.mutation<null, string>({
      query: (id) => ({ url: address(id), method: "DELETE" }),
      invalidatesTags: ["Faq"],
    }),
  }),
});

export const { useGetFaqQuery, useCreateFaqMutation, useUpdateFaqMutation, useDeleteFaqMutation } = faqApi;
