import type { MetadataRoute } from "next";

import { routing } from "@/i18n/routing";
import { languageUrls, pageUrl } from "@/lib/seo";

type Listed = { slug: string; productCount: number };

type Linked = { slug: string };

type Activity = {
  events: readonly Linked[];
  giveaways: readonly Linked[];
  quests: readonly Linked[];
  news: readonly Linked[];
};

export function sitemapPaths(
  categories: readonly Listed[],
  franchises: readonly Listed[],
  products: readonly Linked[],
  boxes: readonly Linked[],
  activity: Activity,
): string[] {
  const filled = (entry: Listed) => entry.productCount > 0;
  return [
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
    ...categories.filter(filled).map(({ slug }) => `/catalog?category=${slug}`),
    ...franchises.filter(filled).map(({ slug }) => `/catalog?franchise=${slug}`),
    ...products.map(({ slug }) => `/product/${slug}`),
    ...boxes.map(({ slug }) => `/mystery-box/${slug}`),
    ...activity.events.map(({ slug }) => `/activity/events/${slug}`),
    ...activity.giveaways.map(({ slug }) => `/activity/giveaways/${slug}`),
    ...activity.quests.map(({ slug }) => `/activity/quests/${slug}`),
    ...activity.news.map(({ slug }) => `/activity/news/${slug}`),
  ];
}

export function sitemapEntries(paths: readonly string[]): MetadataRoute.Sitemap {
  return paths.flatMap((path) => {
    const languages = languageUrls(path);
    return routing.locales.map((locale) => ({ url: pageUrl(locale, path), alternates: { languages } }));
  });
}
