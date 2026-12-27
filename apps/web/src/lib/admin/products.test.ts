import { describe, expect, it } from "vitest";

import { collectPages, productCsv, productParams } from "./products";
import type { AdminProductRow } from "./types";

function page(content: number[], index: number, totalPages: number) {
  return { content, page: index, size: content.length, totalElements: 0, totalPages };
}

describe("productParams", () => {
  it("drops empty filters but keeps the first page", () => {
    expect(productParams({ q: "", category: "", status: "", sort: null, page: 0, size: 20 })).toEqual({ page: 0, size: 20 });
    const sort = { id: "updatedAt", desc: true };
    expect(productParams({ q: "nar", category: "figures", status: "DRAFT", sellerId: "s1", sort, page: 2, size: 50 })).toEqual({
      q: "nar",
      sellerId: "s1",
      category: "figures",
      status: "DRAFT",
      sort: "updated_desc",
      page: 2,
      size: 50,
    });
  });
});

describe("collectPages", () => {
  it("reads every page in order", async () => {
    const rows = await collectPages(async (index) => page([index * 2, index * 2 + 1], index, 3));
    expect(rows).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("stops at an empty result", async () => {
    expect(await collectPages(async (index) => page([], index, 0))).toEqual([]);
  });

  it("fails loudly instead of exporting a partial list", async () => {
    await expect(collectPages(async (index) => page([index], index, 10), 3)).rejects.toThrow();
  });
});

describe("productCsv", () => {
  it("keeps the price string exactly as the server sent it", () => {
    const row: AdminProductRow = {
      id: "1",
      slug: "figure",
      name: { az: "Fiqur", ru: null, en: null },
      categoryName: "Fiqurlar",
      franchiseName: null,
      seller: { id: "s1", name: "Otaku Art" },
      price: "1049.90",
      stock: 0,
      status: "ACTIVE",
      imageUrl: null,
      updatedAt: "2026-12-24T10:05:00Z",
    };
    expect(productCsv([row])[1]).toEqual([
      "Fiqur",
      "figure",
      "Fiqurlar",
      "",
      "Otaku Art",
      "1049.90",
      0,
      "Aktiv",
      "24.12.2026, 14:05",
    ]);
  });
});
