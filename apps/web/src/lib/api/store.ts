import "server-only";

import { connection } from "next/server";

import { ApiError, apiRequest } from "./client";
import type { FaqEntry } from "./support";
import type {
  ActivityEvent,
  ActivityEventDetail,
  Branch,
  Category,
  CertificateOffer,
  Franchise,
  MysteryBox,
  MysteryBoxDetail,
  Giveaway,
  GiveawayDetail,
  NewsDetail,
  NewsPost,
  Page,
  ProductDetail,
  ProductRequest,
  ProductRequestSort,
  Quest,
  QuestDetail,
  ProductSort,
  ProductSummary,
  Review,
  StoreSettings,
} from "./types";

const freshness = 60;
const sitemapFreshness = 3600;
const sitemapPageSize = 100;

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

export type ActivityQuery = { past?: boolean; page?: number; size?: number };

function toSearch(query: ProductQuery | RequestQuery | ActivityQuery): string {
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
  const options = { locale, revalidate: sitemapFreshness };
  async function loadAll<T>(path: string, query: ActivityQuery = {}): Promise<T[]> {
    const load = (page: number) =>
      apiRequest<Page<T>>(`${path}${toSearch({ ...query, page, size: sitemapPageSize })}`, options);
    const first = await load(0);
    const items = [...first.content];
    for (let page = 1; page < first.totalPages; page++) items.push(...(await load(page)).content);
    return items;
  }
  const [categories, franchises, boxes, products, upcoming, past, giveaways, quests, news] = await Promise.all([
    apiRequest<Category[]>("/categories", options),
    apiRequest<Franchise[]>("/franchises", options),
    apiRequest<MysteryBox[]>("/mystery-boxes", options),
    loadAll<ProductSummary>("/products"),
    loadAll<ActivityEvent>("/activity/events"),
    loadAll<ActivityEvent>("/activity/events", { past: true }),
    loadAll<Giveaway>("/activity/giveaways"),
    loadAll<Quest>("/activity/quests"),
    loadAll<NewsPost>("/activity/news"),
  ]);
  return {
    categories,
    franchises,
    boxes,
    products,
    activity: { events: [...upcoming, ...past], giveaways, quests, news },
  };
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

export function getCertificateOffer(locale: string): Promise<CertificateOffer | null> {
  return orFallback(() => apiRequest<CertificateOffer>("/certificates/offer", { locale }), null);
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

export function getEvents(locale: string, query: ActivityQuery = {}): Promise<Page<ActivityEvent> | null> {
  return orFallback(() => apiRequest<Page<ActivityEvent>>(`/activity/events${toSearch(query)}`, { locale }), null);
}

export function getEvent(locale: string, slug: string) {
  return orMissing(() => apiRequest<ActivityEventDetail>(`/activity/events/${encodeURIComponent(slug)}`, { locale }));
}

export function getGiveaways(locale: string, query: ActivityQuery = {}): Promise<Page<Giveaway> | null> {
  return orFallback(() => apiRequest<Page<Giveaway>>(`/activity/giveaways${toSearch(query)}`, { locale }), null);
}

export function getGiveaway(locale: string, slug: string) {
  return orMissing(() => apiRequest<GiveawayDetail>(`/activity/giveaways/${encodeURIComponent(slug)}`, { locale }));
}

export function getQuests(locale: string, query: ActivityQuery = {}): Promise<Page<Quest> | null> {
  return orFallback(() => apiRequest<Page<Quest>>(`/activity/quests${toSearch(query)}`, { locale }), null);
}

export function getQuest(locale: string, slug: string) {
  return orMissing(() => apiRequest<QuestDetail>(`/activity/quests/${encodeURIComponent(slug)}`, { locale }));
}

export function getNews(locale: string, query: ActivityQuery = {}): Promise<Page<NewsPost> | null> {
  return orFallback(
    () => apiRequest<Page<NewsPost>>(`/activity/news${toSearch(query)}`, { locale, revalidate: freshness }),
    null,
  );
}

export function getNewsPost(locale: string, slug: string) {
  return orMissing(() =>
    apiRequest<NewsDetail>(`/activity/news/${encodeURIComponent(slug)}`, { locale, revalidate: freshness }),
  );
}
