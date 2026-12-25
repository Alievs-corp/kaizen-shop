import { describe, expect, it } from "vitest";

import { reviewCsv, reviewParams, reviewSubject } from "./reviews";
import type { AdminReview } from "./types";

const review: AdminReview = {
  id: "1",
  target: "PRODUCT",
  product: { id: "p", slug: "ronin", name: "Ronin", imageUrl: null, active: true },
  authorName: null,
  rating: 4,
  text: "Yaxşıdır",
  photos: ["a", "b"],
  verifiedPurchase: false,
  status: "PENDING",
  revision: 0,
  reply: null,
  createdAt: "2026-01-02T10:00:00Z",
  updatedAt: "2026-01-02T10:00:00Z",
};

describe("review list", () => {
  it("sends only the filters in use", () => {
    const base = { q: "", status: "" as const, target: "" as const, rating: "", page: 1, size: 20 };
    expect(reviewParams({ ...base, sort: null })).toEqual({ page: 1, size: 20 });
    expect(
      reviewParams({
        ...base,
        status: "PENDING",
        target: "STORE",
        rating: "1",
        sort: { id: "createdAt", desc: false },
      }),
    ).toEqual({ page: 1, size: 20, status: "PENDING", target: "STORE", rating: "1", sort: "created_asc" });
  });

  it("names what the review is about", () => {
    expect(reviewSubject(review)).toBe("Ronin");
    expect(reviewSubject({ target: "STORE", product: null })).toBe("Mağaza");
  });

  it("exports readable rows", () => {
    const [head, row] = reviewCsv([review]);
    expect(row).toEqual([
      "Ronin",
      null,
      4,
      "Yaxşıdır",
      2,
      "Xeyr",
      "Yoxlanılır",
      undefined,
      "02.01.2026, 14:00",
    ]);
    expect(row).toHaveLength(head?.length ?? 0);
  });
});
