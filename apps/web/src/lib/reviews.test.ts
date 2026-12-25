import { describe, expect, it, vi } from "vitest";

import type { OwnReview } from "@/lib/api/types";

import { checkPhoto, findOwnReview, photoProblem } from "./reviews";

function review(slug: string): OwnReview {
  return {
    id: slug,
    product: { id: slug, slug, name: slug, imageUrl: null, active: true },
    rating: 5,
    text: "",
    photos: [],
    verifiedPurchase: false,
    status: "PENDING",
    reply: null,
    createdAt: "2026-01-01T00:00:00Z",
  };
}

describe("findOwnReview", () => {
  const pages = [[{ ...review("store"), product: null }, review("a")], [review("b")]];
  const load = vi.fn(async (page: number, size: number) => ({
    content: pages[page] ?? [],
    page,
    size,
    totalElements: 3,
    totalPages: 2,
  }));

  it("looks through every page and skips the store review", async () => {
    expect((await findOwnReview("b", load))?.id).toBe("b");
    expect(load).toHaveBeenCalledTimes(2);
    expect(await findOwnReview("c", load)).toBeNull();
  });
});

describe("review photos", () => {
  it("are checked before the upload", () => {
    expect(checkPhoto({ type: "image/png", size: 10 })).toBeNull();
    expect(checkPhoto({ type: "image/gif", size: 10 })).toBe("photoType");
    expect(checkPhoto({ type: "image/png", size: 0 })).toBe("photoBroken");
    expect(checkPhoto({ type: "image/png", size: 9 * 1024 * 1024 })).toBe("photoSize");
  });

  it("explain why the server refused one", () => {
    expect([400, 413, 415, 429, 503, 0].map(photoProblem)).toEqual([
      "photoBroken",
      "photoSize",
      "photoType",
      "photoLimit",
      "photoFailed",
      "photoFailed",
    ]);
  });
});
