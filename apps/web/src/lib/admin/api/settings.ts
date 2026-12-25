import type { StoreSettings } from "@/lib/api/types";

import { adminApi } from "./base-api";

export const settingsApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    getSettings: build.query<StoreSettings, void>({
      query: () => "admin/settings",
      providesTags: ["Settings"],
      keepUnusedDataFor: 0,
    }),
    updateSettings: build.mutation<StoreSettings, StoreSettings>({
      query: (body) => ({ url: "admin/settings", method: "PUT", body }),
      invalidatesTags: ["Settings"],
    }),
  }),
});

export const { useGetSettingsQuery, useUpdateSettingsMutation } = settingsApi;
