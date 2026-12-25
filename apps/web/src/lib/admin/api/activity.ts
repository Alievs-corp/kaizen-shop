import type {
  AdminEvent,
  AdminGiveaway,
  AdminNews,
  AdminParticipant,
  EventPayload,
  GiveawayEntries,
  GiveawayPayload,
  NewsPayload,
} from "../activity-types";
import { adminApi } from "./base-api";

function recordPath(kind: "events" | "giveaways" | "news", id: string): string {
  return `admin/activity/${kind}/${encodeURIComponent(id)}`;
}

export const activityApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getEvents: build.query<AdminEvent[], void>({
      query: () => "admin/activity/events",
      providesTags: ["Event"],
    }),
    createEvent: build.mutation<AdminEvent, EventPayload>({
      query: (body) => ({ url: "admin/activity/events", method: "POST", body }),
      invalidatesTags: ["Event"],
    }),
    updateEvent: build.mutation<AdminEvent, { id: string; body: EventPayload }>({
      query: ({ id, body }) => ({ url: recordPath("events", id), method: "PUT", body }),
      invalidatesTags: ["Event"],
    }),
    deleteEvent: build.mutation<null, string>({
      query: (id) => ({ url: recordPath("events", id), method: "DELETE" }),
      invalidatesTags: ["Event"],
    }),
    getEventRegistrations: build.query<AdminParticipant[], string>({
      query: (id) => `${recordPath("events", id)}/registrations`,
    }),
    getGiveaways: build.query<AdminGiveaway[], void>({
      query: () => "admin/activity/giveaways",
      providesTags: ["Giveaway"],
    }),
    createGiveaway: build.mutation<AdminGiveaway, GiveawayPayload>({
      query: (body) => ({ url: "admin/activity/giveaways", method: "POST", body }),
      invalidatesTags: ["Giveaway"],
    }),
    updateGiveaway: build.mutation<AdminGiveaway, { id: string; body: GiveawayPayload }>({
      query: ({ id, body }) => ({ url: recordPath("giveaways", id), method: "PUT", body }),
      invalidatesTags: ["Giveaway"],
    }),
    deleteGiveaway: build.mutation<null, string>({
      query: (id) => ({ url: recordPath("giveaways", id), method: "DELETE" }),
      invalidatesTags: ["Giveaway"],
    }),
    getGiveawayEntries: build.query<GiveawayEntries, string>({
      query: (id) => `${recordPath("giveaways", id)}/entries`,
      providesTags: ["GiveawayEntries"],
    }),
    drawGiveaway: build.mutation<GiveawayEntries, { id: string; entryIds: string[] }>({
      query: ({ id, entryIds }) => ({ url: `${recordPath("giveaways", id)}/draw`, method: "POST", body: { entryIds } }),
      invalidatesTags: ["Giveaway", "GiveawayEntries"],
    }),
    getNews: build.query<AdminNews[], void>({
      query: () => "admin/activity/news",
      providesTags: ["News"],
    }),
    createNews: build.mutation<AdminNews, NewsPayload>({
      query: (body) => ({ url: "admin/activity/news", method: "POST", body }),
      invalidatesTags: ["News"],
    }),
    updateNews: build.mutation<AdminNews, { id: string; body: NewsPayload }>({
      query: ({ id, body }) => ({ url: recordPath("news", id), method: "PUT", body }),
      invalidatesTags: ["News"],
    }),
    deleteNews: build.mutation<null, string>({
      query: (id) => ({ url: recordPath("news", id), method: "DELETE" }),
      invalidatesTags: ["News"],
    }),
  }),
});

export const {
  useGetEventsQuery,
  useCreateEventMutation,
  useUpdateEventMutation,
  useDeleteEventMutation,
  useGetEventRegistrationsQuery,
  useGetGiveawaysQuery,
  useCreateGiveawayMutation,
  useUpdateGiveawayMutation,
  useDeleteGiveawayMutation,
  useGetGiveawayEntriesQuery,
  useDrawGiveawayMutation,
  useGetNewsQuery,
  useCreateNewsMutation,
  useUpdateNewsMutation,
  useDeleteNewsMutation,
} = activityApi;
