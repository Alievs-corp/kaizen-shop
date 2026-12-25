import type { UploadedImage } from "../types";
import { adminApi } from "./base-api";

const uploadTimeout = 60_000;

export const mediaApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    uploadImage: build.mutation<UploadedImage, File>({
      query: (file) => {
        const body = new FormData();
        body.append("file", file);
        return { url: "admin/media/images", method: "POST", body, timeout: uploadTimeout };
      },
    }),
  }),
});

export const { useUploadImageMutation } = mediaApi;
