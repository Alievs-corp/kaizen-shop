import { describe, expect, it } from "vitest";

import { readCatalogFilters } from "./catalog-filters";
import { catalogCanonicalPath, languageUrls, pageMetadata, pageUrl } from "./seo";
import { sitemapEntries, sitemapPaths } from "./sitemap";

const site = "http://localhost:3000";

describe("page addresses", () => {
  it("prefixes every language except the default one", () => {
    expect(pageUrl("az", "/")).toBe(`${site}/`);
    expect(pageUrl("ru", "/")).toBe(`${site}/ru`);
    expect(pageUrl("az", "/catalog?category=geyim")).toBe(`${site}/catalog?category=geyim`);
    expect(pageUrl("en", "/product/ronin-hoodie")).toBe(`${site}/en/product/ronin-hoodie`);
  });

  it("names all languages and a default", () => {
    expect(languageUrls("/branches")).toEqual({
      az: `${site}/branches`,
      ru: `${site}/ru/branches`,
      en: `${site}/en/branches`,
      "x-default": `${site}/branches`,
    });
  });

  it("drops search, sorting and stock from the catalogue address", () => {
    const filters = readCatalogFilters({ q: "hudi", category: "geyim", sort: "popular", inStock: "true", page: "2" });
    expect(catalogCanonicalPath(filters)).toBe("/catalog?category=geyim&page=2");
    expect(catalogCanonicalPath(readCatalogFilters({ q: "hudi" }))).toBe("/catalog");
  });
});

describe("page metadata", () => {
  it("falls back to the preview image of the language", () => {
    const metadata = pageMetadata({ locale: "ru", path: "/contact", title: "Контакты" });
    expect(metadata.alternates?.canonical).toBe(`${site}/ru/contact`);
    expect(metadata.openGraph).toMatchObject({
      locale: "ru_RU",
      url: `${site}/ru/contact`,
      images: [{ url: `${site}/brand/social-ru.webp`, width: 1200, height: 630 }],
    });
  });

  it("uses the image of the page when it has one", () => {
    const relative = pageMetadata({ locale: "az", path: "/product/a", title: "A", image: "/demo/a.webp" });
    expect(relative.openGraph).toMatchObject({ images: [{ url: `${site}/demo/a.webp`, alt: "A" }] });
    const uploaded = pageMetadata({ locale: "az", path: "/product/a", title: "A", image: "https://cdn.test/a.webp" });
    expect(uploaded.openGraph).toMatchObject({ images: [{ url: "https://cdn.test/a.webp" }] });
  });
});

describe("sitemap", () => {
  it("lists only categories and universes that have products", () => {
    const paths = sitemapPaths(
      [
        { slug: "geyim", productCount: 2 },
        { slug: "bos", productCount: 0 },
      ],
      [{ slug: "ronin", productCount: 1 }],
      [{ slug: "ronin-hoodie" }],
      [{ slug: "ronin-box" }],
      { events: [{ slug: "kino-gecesi" }], giveaways: [{ slug: "yeni-il" }], quests: [{ slug: "kospley" }], news: [{ slug: "acilis" }] },
    );
    expect(paths).toEqual([
      "/",
      "/catalog",
      "/wishlist",
      "/mystery-box",
      "/gift-certificates",
      "/activity",
      "/activity/events",
      "/activity/giveaways",
      "/activity/quests",
      "/activity/news",
      "/branches",
      "/contact",
      "/support",
      "/catalog?category=geyim",
      "/catalog?franchise=ronin",
      "/product/ronin-hoodie",
      "/mystery-box/ronin-box",
      "/activity/events/kino-gecesi",
      "/activity/giveaways/yeni-il",
      "/activity/quests/kospley",
      "/activity/news/acilis",
    ]);
  });

  it("has one entry for each language with links to the others", () => {
    const entries = sitemapEntries(["/contact"]);
    expect(entries.map((entry) => entry.url)).toEqual([
      `${site}/contact`,
      `${site}/ru/contact`,
      `${site}/en/contact`,
    ]);
    for (const entry of entries) expect(entry.alternates?.languages).toEqual(languageUrls("/contact"));
  });
});
