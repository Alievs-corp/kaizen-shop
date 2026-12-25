import type { Page } from "@/lib/api/types";

import {
  conversationParams,
  type AdminConversation,
  type AdminMessage,
  type ConversationListArgs,
  type ConversationStatus,
  type Person,
} from "../support";
import { adminApi } from "./base-api";

function address(id: string): string {
  return `admin/support/conversations/${encodeURIComponent(id)}`;
}

export const supportApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getConversations: build.query<Page<AdminConversation>, ConversationListArgs>({
      query: (args) => ({ url: "admin/support/conversations", params: conversationParams(args) }),
      providesTags: ["Conversation"],
    }),
    getConversation: build.query<AdminConversation, string>({
      query: address,
      providesTags: ["Conversation"],
    }),
    getConversationMessages: build.query<Page<AdminMessage>, { id: string; page: number; size: number }>({
      query: ({ id, page, size }) => ({ url: `${address(id)}/messages`, params: { page, size } }),
      providesTags: ["ConversationMessage"],
      keepUnusedDataFor: 0,
    }),
    getSupportStaff: build.query<Person[], void>({
      query: () => "admin/support/staff",
    }),
    replyToConversation: build.mutation<AdminMessage, { id: string; text: string }>({
      query: ({ id, text }) => ({ url: `${address(id)}/messages`, method: "POST", body: { text } }),
      invalidatesTags: ["Conversation", "ConversationMessage"],
    }),
    readConversation: build.mutation<null, { id: string; messageId: string }>({
      query: ({ id, messageId }) => ({ url: `${address(id)}/read`, method: "POST", body: { messageId } }),
      invalidatesTags: ["Conversation"],
    }),
    changeConversationStatus: build.mutation<AdminConversation, { id: string; status: ConversationStatus }>({
      query: ({ id, status }) => ({ url: `${address(id)}/status`, method: "PATCH", body: { status } }),
      invalidatesTags: ["Conversation"],
    }),
    assignConversation: build.mutation<AdminConversation, { id: string; assigneeId: string | null }>({
      query: ({ id, assigneeId }) => ({ url: `${address(id)}/assignee`, method: "PUT", body: { assigneeId } }),
      invalidatesTags: ["Conversation"],
    }),
  }),
});

export const {
  useGetConversationsQuery,
  useGetConversationQuery,
  useGetConversationMessagesQuery,
  useLazyGetConversationMessagesQuery,
  useGetSupportStaffQuery,
  useReplyToConversationMutation,
  useReadConversationMutation,
  useChangeConversationStatusMutation,
  useAssignConversationMutation,
} = supportApi;
