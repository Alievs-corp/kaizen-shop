import { describe, expect, it } from "vitest";

import { catalogHref, readCatalogFilters } from "./catalog-filters";

describe("catalog filters", () => {
  it("ignores values that are not slugs or known sorts", () => {
    const filters = readCatalogFilters({ category: "../admin", sort: "random", page: "-3" });
    expect(filters).toMatchObject({ category: undefined, sort: "newest", page: 0 });
  });

  it("resets the page when a filter changes", () => {
    const filters = readCatalogFilters({ category: "geyim", page: "2" });
    expect(catalogHref(filters, { inStock: true })).toBe("/catalog?category=geyim&inStock=true");
  });

  it("keeps the search text while paging", () => {
    const filters = readCatalogFilters({ q: "  hudi " });
    expect(catalogHref(filters, { page: 1 })).toBe("/catalog?q=hudi&page=1");
  });
});
