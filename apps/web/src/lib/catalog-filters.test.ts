import { describe, expect, it } from "vitest";

import { catalogHref, hiddenFields, priceRange, readCatalogFilters } from "./catalog-filters";

describe("catalog filters", () => {
  it("ignores values that are not slugs or known sorts", () => {
    const filters = readCatalogFilters({ category: "../admin", sort: "random", page: "-3" });
    expect(filters).toMatchObject({ category: undefined, sort: "newest", page: 0 });
  });

  it("resets the page when a filter changes", () => {
    const filters = readCatalogFilters({ category: "geyim", page: "2" });
    expect(catalogHref(filters, { inStock: true })).toBe("/catalog?category=geyim&inStock=true");
  });

  it("keeps the price range in the address and survives a reload", () => {
    const filters = readCatalogFilters({ category: "geyim", minPrice: "10,5", maxPrice: "0090" });
    const href = catalogHref(filters, { page: 1 });
    expect(href).toBe("/catalog?category=geyim&minPrice=10.5&maxPrice=90&page=1");
    const again = readCatalogFilters(Object.fromEntries(new URL(href, "http://store").searchParams));
    expect(again).toEqual({ ...filters, page: 1 });
  });

  it("swaps a reversed range and drops anything that is not a price", () => {
    expect(priceRange("100", "9.99")).toEqual({ minPrice: "9.99", maxPrice: "100" });
    expect(priceRange("0.10", "0.1")).toEqual({ minPrice: "0.10", maxPrice: "0.1" });
    expect(priceRange("0", " 20 ")).toEqual({ minPrice: "0", maxPrice: "20" });
    for (const bad of ["", "-5", "1e3", "1.999", "abc", "12345678"]) {
      expect(priceRange(bad, bad)).toEqual({ minPrice: undefined, maxPrice: undefined });
    }
  });

  it("carries the other filters through a plain form", () => {
    const filters = readCatalogFilters({ q: "hudi", franchise: "ronin", maxPrice: "50", inStock: "true", page: "3" });
    expect(hiddenFields(filters, ["q"])).toEqual([
      ["franchise", "ronin"],
      ["maxPrice", "50"],
      ["inStock", "true"],
    ]);
  });

  it("keeps the search text while paging", () => {
    const filters = readCatalogFilters({ q: "  hudi " });
    expect(catalogHref(filters, { page: 1 })).toBe("/catalog?q=hudi&page=1");
  });
});
