import type { OwnReview, Page } from "@/lib/api/types";
import { imageTypes, maxImageBytes } from "@/lib/media";

export const reviewsPerPage = 10;

export const maxReviewText = 2000;

export const maxReviewPhotos = 5;

export const ratings = [1, 2, 3, 4, 5] as const;

const ownPageSize = 100;

export type PhotoProblem = "photoType" | "photoSize" | "photoBroken" | "photoLimit" | "photoFailed";

export function checkPhoto(file: { type: string; size: number }): PhotoProblem | null {
  if (!imageTypes.includes(file.type)) return "photoType";
  if (file.size === 0) return "photoBroken";
  return file.size > maxImageBytes ? "photoSize" : null;
}

export function photoProblem(status: number): PhotoProblem {
  if (status === 400) return "photoBroken";
  if (status === 413) return "photoSize";
  if (status === 415) return "photoType";
  return status === 429 ? "photoLimit" : "photoFailed";
}

export async function findOwnReview(
  slug: string,
  loadPage: (page: number, size: number) => Promise<Page<OwnReview>>,
): Promise<OwnReview | null> {
  for (let page = 0; ; page += 1) {
    const result = await loadPage(page, ownPageSize);
    const found = result.content.find((review) => review.product?.slug === slug);
    if (found) return found;
    if (page + 1 >= result.totalPages) return null;
  }
}
