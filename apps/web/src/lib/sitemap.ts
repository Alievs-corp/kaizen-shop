import type { MetadataRoute } from "next";

import { routing } from "@/i18n/routing";
import { languageUrls, pageUrl } from "@/lib/seo";

type Listed = { slug: string; productCount: number };

export function sitemapPaths(
  categories: readonly Listed[],
  franchises: readonly Listed[],
  products: readonly { slug: string }[],
  boxes: readonly { slug: string }[],
): string[] {
  const filled = (entry: Listed) => entry.productCount > 0;
  return [
    "/",
    "/catalog",
    "/wishlist",
    "/mystery-box",
    "/branches",
    "/contact",
    "/support",
    ...categories.filter(filled).map(({ slug }) => `/catalog?category=${slug}`),
    ...franchises.filter(filled).map(({ slug }) => `/catalog?franchise=${slug}`),
    ...products.map(({ slug }) => `/product/${slug}`),
    ...boxes.map(({ slug }) => `/mystery-box/${slug}`),
  ];
}

export function sitemapEntries(paths: readonly string[]): MetadataRoute.Sitemap {
  return paths.flatMap((path) => {
    const languages = languageUrls(path);
    return routing.locales.map((locale) => ({ url: pageUrl(locale, path), alternates: { languages } }));
  });
}
