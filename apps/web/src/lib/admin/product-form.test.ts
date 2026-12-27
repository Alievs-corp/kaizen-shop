import { describe, expect, it } from "vitest";

import { emptyVariant, isProductField, productFormSchema, productPayload, productValues, toQepik } from "./product-form";
import type { AdminProduct } from "./types";

const product: AdminProduct = {
  id: "p1",
  slug: "fiqur",
  name: { az: "Fiqur", ru: "", en: "" },
  description: { az: "", ru: "", en: "" },
  categoryId: "c1",
  franchiseId: null,
  seller: { id: "s1", name: "Otaku Art" },
  status: "ACTIVE",
  isNew: false,
  images: ["/demo/a.webp"],
  attributes: [],
  variants: [
    {
      id: "v1",
      sku: "A",
      name: { az: "", ru: "", en: "" },
      price: "1049.90",
      compareAtPrice: null,
      stock: 3,
      active: true,
    },
  ],
  updatedAt: "2026-12-25T08:00:00Z",
};

function problems(values: unknown): string[] {
  const result = productFormSchema.safeParse(values);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
}

describe("toQepik", () => {
  it("reads prices without floating point", () => {
    expect(toQepik("0.07")).toBe(BigInt(7));
    expect(toQepik("49,9")).toBe(BigInt(4990));
    expect(toQepik("9999999999.99")).toBe(BigInt("999999999999"));
    for (const bad of ["", "1.999", "-1", "1e3", "abc"]) expect(toQepik(bad)).toBeNull();
  });
});

describe("product form", () => {
  it("keeps variant ids and price strings through a round trip", () => {
    const values = productValues(product);
    expect(problems(values)).toEqual([]);
    const { variants, franchiseId } = productPayload(values);
    expect(franchiseId).toBeNull();
    expect(variants[0]).toMatchObject({ id: "v1", price: "1049.90", compareAtPrice: null, stock: 3, previousStock: 3 });
  });

  it("mentions the seller only when it was changed", () => {
    const values = productValues(product);
    expect(productPayload(values)).not.toHaveProperty("sellerId");
    expect(productPayload({ ...values, sellerId: "s2" }).sellerId).toBe("s2");
    expect(productPayload({ ...values, sellerId: "" }).sellerId).toBeNull();
    expect(productPayload(productValues({ ...product, seller: null }))).not.toHaveProperty("sellerId");
    expect(productPayload(productValues(null))).not.toHaveProperty("sellerId");
  });

  it("starts a new product as a draft with one variant", () => {
    const values = productValues(null);
    expect(values.status).toBe("DRAFT");
    expect(problems(values)).toEqual(["name.az", "categoryId", "variants.0.price"]);
  });

  it("sends a decimal comma as a point", () => {
    const values = productValues(product);
    values.variants = [{ ...emptyVariant, price: "9,5", compareAtPrice: "12,00" }];
    expect(productPayload(values).variants[0]).toMatchObject({ id: null, price: "9.5", compareAtPrice: "12.00" });
  });

  it("points at the variant that is wrong", () => {
    const values = productValues(product);
    const named = { ...emptyVariant, name: { az: "M", ru: "", en: "" }, sku: "A", price: "10", active: false };
    values.variants = [
      { ...named, compareAtPrice: "10.00" },
      { ...named, name: { az: "", ru: "", en: "" } },
    ];
    expect(problems(values)).toEqual(["variants.0.compareAtPrice", "variants.1.name.az", "variants.1.sku", "status"]);
  });

  it("recognises the fields the server can point at", () => {
    for (const key of ["name.az", "variants[3].sku", "attributes[0].value.ru", "images", "sellerId"]) {
      expect(isProductField(key)).toBe(true);
    }
    for (const key of ["variants[0].id", "images[1]", "toString"]) expect(isProductField(key)).toBe(false);
  });
});
