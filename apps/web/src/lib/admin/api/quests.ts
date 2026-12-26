import type { Page } from "@/lib/api/types";

import type { AdminQuest, AdminSubmission, QuestPayload, SubmissionListArgs, SubmissionStatus } from "../activity-types";
import { submissionParams } from "../quests";
import { adminApi } from "./base-api";

const root = "admin/activity/quests";

function address(id: string): string {
  return `${root}/${encodeURIComponent(id)}`;
}

export type SubmissionDecision = {
  questId: string;
  id: string;
  status: SubmissionStatus;
  revision: number;
  reason: string | null;
};

export const questsApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getQuests: build.query<AdminQuest[], void>({
      query: () => root,
      providesTags: ["Quest"],
    }),
    createQuest: build.mutation<AdminQuest, QuestPayload>({
      query: (body) => ({ url: root, method: "POST", body }),
      invalidatesTags: ["Quest"],
    }),
    updateQuest: build.mutation<AdminQuest, { id: string; body: QuestPayload }>({
      query: ({ id, body }) => ({ url: address(id), method: "PUT", body }),
      invalidatesTags: ["Quest"],
    }),
    deleteQuest: build.mutation<null, string>({
      query: (id) => ({ url: address(id), method: "DELETE" }),
      invalidatesTags: ["Quest"],
    }),
    getSubmissions: build.query<Page<AdminSubmission>, SubmissionListArgs>({
      query: (args) => ({ url: `${address(args.questId)}/submissions`, params: submissionParams(args) }),
      providesTags: ["QuestSubmission"],
    }),
    decideSubmission: build.mutation<AdminSubmission, SubmissionDecision>({
      query: ({ questId, id, ...body }) => ({
        url: `${address(questId)}/submissions/${encodeURIComponent(id)}/status`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Quest", "QuestSubmission"],
    }),
  }),
});

export const {
  useGetQuestsQuery,
  useCreateQuestMutation,
  useUpdateQuestMutation,
  useDeleteQuestMutation,
  useGetSubmissionsQuery,
  useDecideSubmissionMutation,
} = questsApi;
