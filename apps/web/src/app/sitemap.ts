import type { MetadataRoute } from "next";

import { routing } from "@/i18n/routing";
import { getSitemapSource } from "@/lib/api/store";
import { sitemapEntries, sitemapPaths } from "@/lib/sitemap";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { categories, franchises, products, boxes, activity } = await getSitemapSource(routing.defaultLocale);
  return sitemapEntries(sitemapPaths(categories, franchises, products, boxes, activity));
}
