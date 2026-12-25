import { describe, expect, it } from "vitest";

import { productRequestCsv, productRequestParams } from "./product-requests";

describe("product request list", () => {
  it("sends only the filters in use", () => {
    const base = { q: "", status: "" as const, page: 0, size: 20 };
    expect(productRequestParams({ ...base, sort: null })).toEqual({ page: 0, size: 20 });
    expect(
      productRequestParams({ ...base, q: "neko", status: "PENDING", sort: { id: "voteCount", desc: true } }),
    ).toEqual({ page: 0, size: 20, q: "neko", status: "PENDING", sort: "votes_desc" });
    expect(productRequestParams({ ...base, sort: { id: "toString", desc: true } })).toEqual({ page: 0, size: 20 });
  });

  it("exports readable rows", () => {
    const rows = productRequestCsv([
      {
        id: "1",
        name: "Neko lampa",
        link: null,
        status: "APPROVED",
        voteCount: 7,
        authorName: "Aysel",
        product: null,
        createdAt: "2026-01-02T10:00:00Z",
      },
    ]);
    expect(rows[1]).toEqual(["Neko lampa", 7, "Siyahıda", null, "Aysel", undefined, "02.01.2026, 14:00"]);
    expect(rows[1]).toHaveLength(rows[0]?.length ?? 0);
  });
});
