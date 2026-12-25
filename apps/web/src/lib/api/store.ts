import "server-only";

import { connection } from "next/server";

import { ApiError, apiRequest } from "./client";
import type { FaqEntry } from "./support";
import type {
  Branch,
  Category,
  Franchise,
  MysteryBox,
  MysteryBoxDetail,
  Page,
  ProductDetail,
  ProductRequest,
  ProductRequestSort,
  ProductSort,
  ProductSummary,
  Review,
  StoreSettings,
} from "./types";

const freshness = 60;
const sitemapFreshness = 3600;

export type ProductQuery = {
  q?: string;
  category?: string;
  franchise?: string;
  minPrice?: string;
  maxPrice?: string;
  inStock?: boolean;
  isNew?: boolean;
  sort?: ProductSort;
  page?: number;
  size?: number;
};

export type RequestQuery = { q?: string; sort?: ProductRequestSort; page?: number; size?: number };

function toSearch(query: ProductQuery | RequestQuery): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "" && value !== false) params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : "";
}

async function orFallback<T>(load: () => Promise<T>, fallback: T): Promise<T> {
  await connection();
  try {
    return await load();
  } catch (error) {
    console.error("store api unavailable", error instanceof Error ? error.message : error);
    return fallback;
  }
}

const emptyPage: Page<ProductSummary> = { content: [], page: 0, size: 0, totalElements: 0, totalPages: 0 };

const emptySettings: StoreSettings = {
  phone: "",
  email: "",
  address: "",
  instagramUrl: "",
  tiktokUrl: "",
  youtubeUrl: "",
  telegramUrl: "",
  whatsappUrl: "",
};

export function getCategories(locale: string) {
  return orFallback(() => apiRequest<Category[]>("/categories", { locale, revalidate: freshness }), []);
}

export function getFranchises(locale: string) {
  return orFallback(() => apiRequest<Franchise[]>("/franchises", { locale, revalidate: freshness }), []);
}

export function getProducts(locale: string, query: ProductQuery = {}) {
  return orFallback(
    () => apiRequest<Page<ProductSummary>>(`/products${toSearch(query)}`, { locale, revalidate: freshness }),
    emptyPage,
  );
}

export async function getSitemapSource(locale: string) {
  const load = (page: number) =>
    apiRequest<Page<ProductSummary>>(`/products${toSearch({ page, size: 100 })}`, { locale, revalidate: sitemapFreshness });
  const [categories, franchises, boxes, first] = await Promise.all([
    apiRequest<Category[]>("/categories", { locale, revalidate: sitemapFreshness }),
    apiRequest<Franchise[]>("/franchises", { locale, revalidate: sitemapFreshness }),
    apiRequest<MysteryBox[]>("/mystery-boxes", { locale, revalidate: sitemapFreshness }),
    load(0),
  ]);
  const products = [...first.content];
  for (let page = 1; page < first.totalPages; page++) products.push(...(await load(page)).content);
  return { categories, franchises, boxes, products };
}

async function orMissing<T>(load: () => Promise<T>): Promise<T | null> {
  await connection();
  try {
    return await load();
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export function getProduct(locale: string, slug: string) {
  return orMissing(() =>
    apiRequest<ProductDetail>(`/products/${encodeURIComponent(slug)}`, { locale, revalidate: freshness }),
  );
}

export async function getMysteryBoxes(locale: string) {
  await connection();
  return apiRequest<MysteryBox[]>("/mystery-boxes", { locale, revalidate: freshness });
}

export function getMysteryBox(locale: string, slug: string) {
  return orMissing(() =>
    apiRequest<MysteryBoxDetail>(`/mystery-boxes/${encodeURIComponent(slug)}`, { locale, revalidate: freshness }),
  );
}

export function getSimilarProducts(locale: string, slug: string) {
  return orFallback(
    () =>
      apiRequest<ProductSummary[]>(`/products/${encodeURIComponent(slug)}/similar?limit=8`, {
        locale,
        revalidate: freshness,
      }),
    [],
  );
}

export function getBranches(locale: string) {
  return orFallback(() => apiRequest<Branch[]>("/branches", { locale, revalidate: freshness }), []);
}

export function getFaq(locale: string) {
  return orFallback(() => apiRequest<FaqEntry[]>("/support/faq", { locale, revalidate: freshness }), []);
}

export function getSettings(locale: string) {
  return orFallback(
    () => apiRequest<StoreSettings>("/settings", { locale, revalidate: freshness }),
    emptySettings,
  );
}

export function getProductRequests(
  locale: string,
  query: RequestQuery,
  token: string | undefined,
): Promise<Page<ProductRequest> | null> {
  return orFallback(
    () => apiRequest<Page<ProductRequest>>(`/wishlist/requests${toSearch(query)}`, { locale, token }),
    null,
  );
}

export function getReviews(locale: string, slug: string, size: number): Promise<Page<Review> | null> {
  return orFallback(
    () =>
      apiRequest<Page<Review>>(`/products/${encodeURIComponent(slug)}/reviews?size=${size}`, {
        locale,
        revalidate: freshness,
      }),
    null,
  );
}
