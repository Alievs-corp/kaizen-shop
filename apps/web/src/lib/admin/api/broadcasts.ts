import type { Page } from "@/lib/api/types";

import {
  broadcastParams,
  type AdminBroadcast,
  type Audience,
  type BroadcastListArgs,
  type BroadcastPayload,
} from "../broadcasts";
import { adminApi } from "./base-api";

function address(id: string): string {
  return `admin/broadcasts/${encodeURIComponent(id)}`;
}

export const broadcastsApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getBroadcasts: build.query<Page<AdminBroadcast>, BroadcastListArgs>({
      query: (args) => ({ url: "admin/broadcasts", params: broadcastParams(args) }),
      providesTags: ["Broadcast"],
    }),
    getBroadcast: build.query<AdminBroadcast, string>({
      query: address,
      providesTags: ["Broadcast"],
      keepUnusedDataFor: 0,
    }),
    getAudience: build.query<Audience, void>({
      query: () => "admin/broadcasts/audience",
      keepUnusedDataFor: 0,
    }),
    createBroadcast: build.mutation<AdminBroadcast, BroadcastPayload>({
      query: (body) => ({ url: "admin/broadcasts", method: "POST", body }),
      invalidatesTags: ["Broadcast"],
    }),
    updateBroadcast: build.mutation<AdminBroadcast, { id: string; body: BroadcastPayload }>({
      query: ({ id, body }) => ({ url: address(id), method: "PUT", body }),
      invalidatesTags: ["Broadcast"],
    }),
    deleteBroadcast: build.mutation<null, string>({
      query: (id) => ({ url: address(id), method: "DELETE" }),
      invalidatesTags: ["Broadcast"],
    }),
    actOnBroadcast: build.mutation<AdminBroadcast, { id: string; action: "send" | "cancel" | "retry" }>({
      query: ({ id, action }) => ({ url: `${address(id)}/${action}`, method: "POST" }),
      invalidatesTags: ["Broadcast"],
    }),
  }),
});

export const {
  useGetBroadcastsQuery,
  useGetBroadcastQuery,
  useGetAudienceQuery,
  useCreateBroadcastMutation,
  useUpdateBroadcastMutation,
  useDeleteBroadcastMutation,
  useActOnBroadcastMutation,
} = broadcastsApi;
