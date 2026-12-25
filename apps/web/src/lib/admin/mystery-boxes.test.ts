import { describe, expect, it } from "vitest";

import {
  boxProblem,
  isMysteryBoxField,
  mysteryBoxFormSchema,
  mysteryBoxPayload,
  mysteryBoxValues,
  poolEntries,
  seriesText,
} from "./mystery-boxes";
import type { AdminMysteryBox, AdminProduct } from "./types";

const text = (az: string) => ({ az, ru: "", en: "" });

const box: AdminMysteryBox = {
  id: "b1",
  slug: "ejdaha",
  name: text("Əjdaha"),
  description: text(""),
  franchiseId: null,
  accent: "sun",
  imageUrl: null,
  price: "25.00",
  approximateValue: "40.00",
  itemCount: 1,
  seriesLimit: 50,
  soldCount: 7,
  sortOrder: 2,
  active: true,
  availableItems: 1,
  pool: [
    {
      weight: 5,
      variant: {
        variantId: "v1",
        productId: "p1",
        slug: "hudi",
        name: "Hudi",
        variantName: "M",
        imageUrl: null,
        price: "69.00",
        stock: 3,
        onSale: true,
      },
    },
  ],
  updatedAt: "2026-12-25T08:00:00Z",
};

function problems(values: unknown): string[] {
  const result = mysteryBoxFormSchema.safeParse(values);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
}

describe("mystery box form", () => {
  it("keeps prices as text and numbers whole through a round trip", () => {
    const values = mysteryBoxValues(box, 9);
    expect(problems(values)).toEqual([]);
    expect(values.pool[0]?.label).toBe("Hudi, M");
    expect(mysteryBoxPayload({ ...values, price: "30,5", seriesLimit: "" })).toMatchObject({
      price: "30.5",
      seriesLimit: null,
      itemCount: 1,
      franchiseId: null,
      imageUrl: null,
      pool: [{ variantId: "v1", weight: 5 }],
    });
  });

  it("starts a hidden box that only lacks its name and prices", () => {
    const values = mysteryBoxValues(null, 4);
    expect(values.active).toBe(false);
    expect(problems(values)).toEqual(["name.az", "price", "approximateValue"]);
  });

  it("wants a pool that can fill an active box", () => {
    const values = mysteryBoxValues(box, 9);
    expect(problems({ ...values, itemCount: "2" })).toEqual(["pool"]);
    expect(problems({ ...values, itemCount: "2", active: false })).toEqual([]);
    expect(problems({ ...values, itemCount: "21", active: false })).toEqual(["itemCount"]);
    expect(problems({ ...values, seriesLimit: "0" })).toEqual(["seriesLimit"]);
  });

  it("adds the active sizes that are not in the pool yet", () => {
    const variant = { sku: "", name: text("L"), price: "10.00", compareAtPrice: null, stock: 1, active: true };
    const product = {
      name: text("Hudi"),
      status: "ACTIVE",
      variants: [
        { ...variant, id: "v1" },
        { ...variant, id: "v2" },
        { ...variant, id: "v3", active: false },
      ],
    } as AdminProduct;
    expect(poolEntries(product, new Set(["v1"])).map((entry) => entry.variantId)).toEqual(["v2"]);
  });

  it("recognises the fields the server can point at", () => {
    for (const path of ["name.az", "pool", "seriesLimit"]) expect(isMysteryBoxField(path)).toBe(true);
    for (const path of ["pool.0.variantId", "soldCount", "name"]) expect(isMysteryBoxField(path)).toBe(false);
  });
});

describe("mystery box state", () => {
  it("explains why a box cannot be sold", () => {
    expect(boxProblem(box)).toBeNull();
    expect(boxProblem({ ...box, soldCount: 50 })).toBe("soldOut");
    expect(boxProblem({ ...box, availableItems: 0 })).toBe("shortPool");
    expect(seriesText(box)).toBe("7 / 50");
    expect(seriesText({ ...box, seriesLimit: null })).toBe("Limitsiz");
  });
});
