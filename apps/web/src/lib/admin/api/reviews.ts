import type { Page, ReviewStatus } from "@/lib/api/types";

import { reviewParams } from "../reviews";
import type { AdminReview, ReviewListArgs } from "../types";
import { adminApi } from "./base-api";

function address(id: string): string {
  return `admin/reviews/${encodeURIComponent(id)}`;
}

export const reviewsApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getReviews: build.query<Page<AdminReview>, ReviewListArgs>({
      query: (args) => ({ url: "admin/reviews", params: reviewParams(args) }),
      providesTags: ["Review"],
    }),
    changeReviewStatus: build.mutation<AdminReview, { id: string; status: ReviewStatus; revision: number }>({
      query: ({ id, ...body }) => ({ url: `${address(id)}/status`, method: "PATCH", body }),
      invalidatesTags: ["Review"],
    }),
    saveReviewReply: build.mutation<AdminReview, { id: string; text: string }>({
      query: ({ id, text }) => ({ url: `${address(id)}/reply`, method: "PUT", body: { text } }),
      invalidatesTags: ["Review"],
    }),
    deleteReviewReply: build.mutation<AdminReview, string>({
      query: (id) => ({ url: `${address(id)}/reply`, method: "DELETE" }),
      invalidatesTags: ["Review"],
    }),
  }),
});

export const {
  useGetReviewsQuery,
  useChangeReviewStatusMutation,
  useSaveReviewReplyMutation,
  useDeleteReviewReplyMutation,
} = reviewsApi;
