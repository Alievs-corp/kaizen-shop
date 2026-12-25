import type { AdminMysteryBox, MysteryBoxPayload } from "../types";
import { adminApi } from "./base-api";

function address(id: string): string {
  return `admin/mystery-boxes/${encodeURIComponent(id)}`;
}

export const mysteryBoxesApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getMysteryBoxes: build.query<AdminMysteryBox[], void>({
      query: () => "admin/mystery-boxes",
      providesTags: ["MysteryBox", "Product"],
    }),
    createMysteryBox: build.mutation<AdminMysteryBox, MysteryBoxPayload>({
      query: (body) => ({ url: "admin/mystery-boxes", method: "POST", body }),
      invalidatesTags: ["MysteryBox"],
    }),
    updateMysteryBox: build.mutation<AdminMysteryBox, { id: string; body: MysteryBoxPayload }>({
      query: ({ id, body }) => ({ url: address(id), method: "PUT", body }),
      invalidatesTags: ["MysteryBox"],
    }),
    deleteMysteryBox: build.mutation<null, string>({
      query: (id) => ({ url: address(id), method: "DELETE" }),
      invalidatesTags: ["MysteryBox"],
    }),
  }),
});

export const {
  useGetMysteryBoxesQuery,
  useCreateMysteryBoxMutation,
  useUpdateMysteryBoxMutation,
  useDeleteMysteryBoxMutation,
} = mysteryBoxesApi;
