import { describe, expect, it } from "vitest";

import {
  sellerChoices,
  sellerConflict,
  sellerCreate,
  sellerCreateSchema,
  sellerCsv,
  sellerParams,
  sellerProductsPath,
  sellerUpdate,
  sellerUpdateSchema,
  type AdminSeller,
} from "./sellers";

const seller: AdminSeller = {
  id: "s1",
  name: "Otaku Art",
  slug: "otaku-art",
  active: false,
  owner: { id: "u1", phone: "+994501112233", name: null },
  productCount: 12,
  commissionPercent: "12.50",
  available: "90.00",
  createdAt: "2026-12-24T10:05:00Z",
  updatedAt: "2026-12-24T10:05:00Z",
};

describe("sellerParams", () => {
  it("maps the filters and the sortable columns to the query", () => {
    const sort = { id: "productCount", desc: true };
    expect(sellerParams({ q: "ota", active: "INACTIVE", sort, page: 1, size: 20 })).toEqual({
      page: 1,
      size: 20,
      q: "ota",
      active: false,
      sort: "products_desc",
    });
    expect(sellerParams({ q: "", active: "ACTIVE", sort: null, page: 0, size: 20 })).toEqual({
      page: 0,
      size: 20,
      active: true,
    });
    expect(sellerParams({ q: "", active: "", sort: { id: "owner", desc: false }, page: 0, size: 20 })).toEqual({
      page: 0,
      size: 20,
    });
  });
});

describe("seller forms", () => {
  it("sends the phone in full and the trimmed name", () => {
    const values = sellerCreateSchema.parse({ phone: "050 111 22 33", name: " Otaku Art ", commissionPercent: "7,5" });
    expect(sellerCreate(values)).toEqual({ phone: "+994501112233", name: "Otaku Art", commissionPercent: "7.5" });
    expect(sellerUpdate(sellerUpdateSchema.parse({ name: " Otaku ", active: false, commissionPercent: "" }))).toEqual({
      name: "Otaku",
      active: false,
      commissionPercent: null,
    });
  });

  it("rejects a bad phone and an empty name", () => {
    expect(sellerUpdateSchema.safeParse({ name: "Otaku", active: true, commissionPercent: "100.01" }).success).toBe(false);
    expect(sellerCreateSchema.safeParse({ phone: "12", name: "Otaku", commissionPercent: "" }).success).toBe(false);
    expect(sellerCreateSchema.safeParse({ phone: "0501112233", name: " ", commissionPercent: "" }).success).toBe(false);
    expect(sellerUpdateSchema.safeParse({ name: "", active: true, commissionPercent: "" }).success).toBe(false);
  });
});

describe("sellerConflict", () => {
  const failure = (message: string, status = 409) => ({ status, message, fields: {} });

  it("explains why the phone cannot become a seller", () => {
    expect(sellerConflict(failure("This account is blocked"))).toContain("bloklanıb");
    expect(sellerConflict(failure("Some new wording"))).toContain("satıcı");
  });

  it("leaves other failures alone", () => {
    expect(sellerConflict(failure("Validation failed", 400))).toBeNull();
    expect(sellerConflict(new Error("x"))).toBeNull();
  });
});

describe("sellerChoices", () => {
  it("marks inactive sellers and keeps the current one when it is not in the list", () => {
    expect(sellerChoices([seller], { id: "s9", name: "Köhnə" })).toEqual([
      { value: "s9", label: "Köhnə" },
      { value: "s1", label: "Otaku Art (aktiv deyil)" },
    ]);
    expect(sellerChoices([seller], { id: "s1", name: "Otaku Art" })).toHaveLength(1);
    expect(sellerChoices([], null)).toEqual([]);
  });
});

describe("sellers list", () => {
  it("exports a readable row", () => {
    expect(sellerCsv([seller])[1]).toEqual([
      "Otaku Art",
      "otaku-art",
      null,
      "+994501112233",
      "Aktiv deyil",
      12,
      "12.50",
      "90.00",
      "24.12.2026, 14:05",
    ]);
  });

  it("exports a seller without an owner", () => {
    expect(sellerCsv([{ ...seller, owner: null }])[1]?.slice(2, 4)).toEqual([null, null]);
  });

  it("links to the products of one seller", () => {
    expect(sellerProductsPath("a b")).toBe("/admin/products?sellerId=a%20b");
  });
});
