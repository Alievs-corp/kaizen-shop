import type { Role } from "@/lib/api/types";

import type { UploadedImage } from "../types";
import { uploadAddress } from "../uploads";
import { adminApi } from "./base-api";

const uploadTimeout = 60_000;

export const mediaApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    uploadImage: build.mutation<UploadedImage, { file: File; role: Role }>({
      query: ({ file, role }) => {
        const body = new FormData();
        body.append("file", file);
        return { url: uploadAddress(role), method: "POST", body, timeout: uploadTimeout };
      },
    }),
  }),
});

export const { useUploadImageMutation } = mediaApi;
