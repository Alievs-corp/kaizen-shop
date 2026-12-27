import { describe, expect, it } from "vitest";

import { describeError } from "./api/errors";
import { productValues } from "./product-form";
import {
  describeSellerError,
  isSellerInactive,
  restoreStockIndexes,
  sellerOrderCsv,
  sellerOrderParams,
  sellerOrderStatusOptions,
  sellerProductCsv,
  sellerProductParams,
  sellerProductPayload,
  sellerProductValues,
  stockChanges,
  stockFormSchema,
  stockValues,
  withCurrentOption,
  type SellerProduct,
} from "./seller-area";

const text = { az: "", ru: "", en: "" };

const variant = (id: string, stock: number) => ({
  id,
  sku: id.toUpperCase(),
  name: { ...text, az: id },
  price: "49.90",
  compareAtPrice: null,
  stock,
  active: true,
});

const product: SellerProduct = {
  id: "p1",
  slug: "fiqur",
  name: { ...text, az: "Fiqur" },
  description: text,
  categoryId: "c1",
  franchiseId: null,
  status: "ACTIVE",
  images: [],
  attributes: [],
  variants: [variant("v1", 3), variant("v2", 0), variant("v3", 8)],
  updatedAt: "2026-12-24T10:05:00Z",
};

const refusal = (status: number, fields: Record<string, string> = {}) => ({ status, message: "x", fields });

describe("inactive seller", () => {
  it("is what a 403 in the seller area means", () => {
    expect(isSellerInactive(refusal(403))).toBe(true);
    expect(isSellerInactive(refusal(404))).toBe(false);
    expect(isSellerInactive(undefined)).toBe(false);
    expect(describeSellerError(refusal(403))).toContain("aktiv deyil");
    expect(describeSellerError(refusal(500))).toBe(describeError(refusal(500)));
  });
});

describe("seller products", () => {
  it("maps the filters to the query", () => {
    const sort = { id: "updatedAt", desc: true };
    expect(
      sellerProductParams({ q: "nar", status: "DRAFT", stock: "OUT_OF_STOCK", sort, page: 1, size: 20 }),
    ).toEqual({ q: "nar", status: "DRAFT", stock: "OUT_OF_STOCK", sort: "updated_desc", page: 1, size: 20 });
    expect(sellerProductParams({ q: "", status: "", stock: "", sort: null, page: 0, size: 20 })).toEqual({
      page: 0,
      size: 20,
    });
  });

  it("never sends what only the team decides", () => {
    const body = sellerProductPayload(sellerProductValues(product));
    for (const key of ["slug", "status", "isNew", "sellerId", "seller"]) expect(body).not.toHaveProperty(key);
    expect(body).toMatchObject({ categoryId: "c1", franchiseId: null, name: { az: "Fiqur" } });
    expect(body.variants[0]).toMatchObject({ id: "v1", price: "49.90", stock: 3, previousStock: 3 });
  });

  it("starts a new product empty", () => {
    expect(sellerProductValues(null)).toEqual(productValues(null));
  });

  it("exports the price exactly as the server sent it", () => {
    const row = {
      id: "p1",
      name: "Fiqur",
      slug: "fiqur",
      status: "DRAFT" as const,
      price: "1049.90",
      stock: 2,
      image: null,
      updatedAt: "2026-12-24T10:05:00Z",
    };
    expect(sellerProductCsv([row])[1]).toEqual(["Fiqur", "fiqur", "1049.90", 2, "Qaralama", "24.12.2026, 14:05"]);
  });

  it("keeps a category that is no longer public selectable", () => {
    const options = [{ value: "c1", label: "Fiqurlar" }];
    expect(withCurrentOption(options, "c1", "Hazırkı")).toEqual(options);
    expect(withCurrentOption(options, "", "Hazırkı")).toEqual(options);
    expect(withCurrentOption(options, "c2", "Hazırkı")).toEqual([{ value: "c2", label: "Hazırkı" }, ...options]);
  });
});

describe("stock form", () => {
  it("sends only the variants whose stock was changed", () => {
    const values = stockValues(product);
    expect(stockChanges(product, values)).toEqual({ indexes: [], body: { variants: [] } });
    values.variants = values.variants.map((item, index) => (index === 0 ? item : { ...item, stock: "05" }));
    expect(stockChanges(product, values)).toEqual({
      indexes: [1, 2],
      body: {
        variants: [
          { id: "v2", stock: 5, previousStock: 0 },
          { id: "v3", stock: 5, previousStock: 8 },
        ],
      },
    });
  });

  it("accepts whole numbers only", () => {
    const values = stockValues(product);
    expect(stockFormSchema.safeParse(values).success).toBe(true);
    for (const stock of ["", "-1", "1.5", "abc"]) {
      expect(stockFormSchema.safeParse({ variants: [{ id: "v1", stock }] }).success).toBe(false);
    }
  });

  it("points a server error at the row it came from", () => {
    const error = refusal(400, { "variants[1].stock": "too many", other: "y" });
    expect(restoreStockIndexes(error, [1, 2])).toEqual(
      refusal(400, { "variants[2].stock": "too many", other: "y" }),
    );
    expect(restoreStockIndexes("broken", [1])).toBe("broken");
  });
});

describe("seller orders", () => {
  it("covers whole days in Baku time", () => {
    expect(
      sellerOrderParams({ q: "104", status: "PAID", from: "2026-12-01", to: "2026-12-02", page: 0, size: 20 }),
    ).toEqual({
      page: 0,
      size: 20,
      q: "104",
      status: "PAID",
      from: "2026-11-30T20:00:00.000Z",
      to: "2026-12-02T20:00:00.000Z",
    });
    expect(sellerOrderParams({ q: "", status: "", from: "", to: "", page: 0, size: 20 })).toEqual({ page: 0, size: 20 });
  });

  it("offers no status of an order that was never paid", () => {
    const values = sellerOrderStatusOptions.map((option) => option.value);
    expect(values).toContain("PAID");
    expect(values).toContain("REFUNDED");
    for (const status of ["PENDING_PAYMENT", "EXPIRED", "CANCELLED"]) expect(values).not.toContain(status);
  });

  it("exports one row for every line", () => {
    const line = { lineId: "l1", name: "Fiqur", variantName: "M", image: null, quantity: 2 };
    const rows = sellerOrderCsv([
      {
        orderNumber: 1042,
        orderedAt: "2026-12-24T10:05:00Z",
        status: "PAID",
        fulfilment: "PICKUP",
        items: [line, { ...line, lineId: "l2", variantName: "", quantity: 1 }],
      },
    ]);
    expect(rows).toHaveLength(3);
    expect(rows[1]).toEqual([1042, "24.12.2026, 14:05", "Ödənilib", "Filialdan götürmə", "Fiqur", "M", 2]);
  });
});
