import { describe, expect, it } from "vitest";

import type { MysteryBox } from "@/lib/api/types";
import { boxesHref, boxState, boxThemes, readBoxFilters, revealedItems, selectBoxes } from "@/lib/mystery-boxes";

const ronin = { id: "t1", slug: "ronin", name: "Ronin" };

function box(slug: string, price: string, theme: MysteryBox["theme"] = null): MysteryBox {
  return {
    id: slug,
    slug,
    name: slug,
    theme,
    accent: "sun",
    imageUrl: null,
    price,
    approximateValue: price,
    itemCount: 3,
    seriesLimit: null,
    remaining: null,
    available: true,
  };
}

const boxes = [box("b", "100.00", ronin), box("a", "25.50"), box("c", "9.90", ronin)];
const slugs = (list: MysteryBox[]) => list.map(({ slug }) => slug);

describe("box filters", () => {
  it("ignores values it does not know", () => {
    expect(readBoxFilters({ theme: "../x", sort: "random" })).toEqual({ theme: undefined, sort: "featured" });
    expect(readBoxFilters({ theme: "ronin", sort: "price_asc" })).toEqual({ theme: "ronin", sort: "price_asc" });
  });

  it("keeps the other filter in the address", () => {
    const filters = { theme: "ronin", sort: "price_asc" } as const;
    expect(boxesHref(filters, { sort: "price_desc" })).toBe("/mystery-box?theme=ronin&sort=price_desc");
    expect(boxesHref(filters, { theme: undefined, sort: "featured" })).toBe("/mystery-box");
  });

  it("filters by theme and orders by amount, not by text", () => {
    expect(slugs(selectBoxes(boxes, { sort: "featured" }))).toEqual(["b", "a", "c"]);
    expect(slugs(selectBoxes(boxes, { sort: "price_asc" }))).toEqual(["c", "a", "b"]);
    expect(slugs(selectBoxes(boxes, { sort: "price_desc", theme: "ronin" }))).toEqual(["b", "c"]);
    expect(slugs(selectBoxes(boxes, { sort: "featured", theme: "mixed" }))).toEqual(["a"]);
  });

  it("lists each theme once and mixed boxes last", () => {
    expect(boxThemes(boxes, "Mixed")).toEqual([
      { slug: "ronin", name: "Ronin" },
      { slug: "mixed", name: "Mixed" },
    ]);
  });
});

describe("box state", () => {
  it("tells a finished series from a box that is out of stock", () => {
    expect(boxState({ available: false, remaining: 0 })).toBe("soldOut");
    expect(boxState({ available: false, remaining: 4 })).toBe("unavailable");
    expect(boxState({ available: false, remaining: null })).toBe("unavailable");
    expect(boxState({ available: true, remaining: 1 })).toBe("available");
  });
});

describe("revealed items", () => {
  const items = [{ productId: "p", name: "Mug", variantName: "", imageUrl: null }];

  it("shows contents only after delivery", () => {
    expect(revealedItems({ status: "SOLD", items: null })).toBeNull();
    expect(revealedItems({ status: "SOLD", items })).toBeNull();
    expect(revealedItems({ status: "DELIVERED", items: null })).toBeNull();
    expect(revealedItems({ status: "DELIVERED", items })).toEqual(items);
  });
});
