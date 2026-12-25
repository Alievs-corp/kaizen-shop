import type { Metadata } from "next";

import { routing, type Locale } from "@/i18n/routing";
import { catalogHref, readCatalogFilters, type CatalogFilters } from "@/lib/catalog-filters";
import { siteUrl } from "@/lib/env";

const openGraphLocales: Record<Locale, string> = { az: "az_AZ", ru: "ru_RU", en: "en_US" };

const socialImageSize = { width: 1200, height: 630 };

function toLocale(locale: string): Locale {
  return routing.locales.find((candidate) => candidate === locale) ?? routing.defaultLocale;
}

export function pageUrl(locale: string, path: string): string {
  const prefix = toLocale(locale) === routing.defaultLocale ? "" : `/${locale}`;
  const localized = path === "/" ? prefix || "/" : `${prefix}${path}`;
  return new URL(localized, siteUrl).href;
}

export function languageUrls(path: string): Record<string, string> {
  return {
    ...Object.fromEntries(routing.locales.map((locale) => [locale, pageUrl(locale, path)])),
    "x-default": pageUrl(routing.defaultLocale, path),
  };
}

export type PageDetails = {
  locale: string;
  path: string;
  title: string;
  description?: string;
  image?: string | null;
};

export function pageMetadata({ locale, path, title, description, image }: PageDetails): Metadata {
  const language = toLocale(locale);
  const preview = image
    ? { url: new URL(image, siteUrl).href, alt: title }
    : { url: new URL(`/brand/social-${language}.webp`, siteUrl).href, alt: "Kaizen Shop", ...socialImageSize };
  return {
    title,
    description,
    alternates: { canonical: pageUrl(language, path), languages: languageUrls(path) },
    openGraph: {
      siteName: "Kaizen Shop",
      type: "website",
      locale: openGraphLocales[language],
      url: pageUrl(language, path),
      title,
      description,
      images: [preview],
    },
    twitter: { card: image ? "summary" : "summary_large_image", title, description, images: [preview] },
  };
}

export function catalogCanonicalPath({ category, franchise, page }: CatalogFilters): string {
  return catalogHref(readCatalogFilters({}), { category, franchise, page });
}
