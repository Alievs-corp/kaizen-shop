import type { ProductSort } from "@/lib/api/types";

export type CatalogFilters = {
  q: string;
  category?: string;
  franchise?: string;
  minPrice?: string;
  maxPrice?: string;
  sort: ProductSort;
  inStock: boolean;
  page: number;
};

const sortValues: readonly string[] = ["newest", "popular", "price_asc", "price_desc"];
const pricePattern = /^\d{1,7}([.,]\d{1,2})?$/;
const slugPattern = /^[a-z0-9-]{1,80}$/;

type Query = Record<string, string | string[] | undefined>;

function single(query: Query, key: string): string {
  const value = query[key];
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function slug(query: Query, key: string): string | undefined {
  const value = single(query, key);
  return slugPattern.test(value) ? value : undefined;
}

function price(text: string): string | undefined {
  const value = text.trim();
  if (!pricePattern.test(value)) return undefined;
  const [whole = "", fraction] = value.replace(",", ".").split(".");
  const units = whole.replace(/^0+(?=\d)/, "");
  return fraction ? `${units}.${fraction}` : units;
}

function cents(value: string): number {
  const [whole = "", fraction = ""] = value.split(".");
  return Number(whole + fraction.padEnd(2, "0"));
}

export function priceRange(from: string, to: string): Pick<CatalogFilters, "minPrice" | "maxPrice"> {
  const minPrice = price(from);
  const maxPrice = price(to);
  if (minPrice && maxPrice && cents(minPrice) > cents(maxPrice)) return { minPrice: maxPrice, maxPrice: minPrice };
  return { minPrice, maxPrice };
}

export function readCatalogFilters(query: Query): CatalogFilters {
  const sort = single(query, "sort");
  const page = Number.parseInt(single(query, "page"), 10);
  return {
    q: single(query, "q").trim().slice(0, 80),
    category: slug(query, "category"),
    franchise: slug(query, "franchise"),
    ...priceRange(single(query, "minPrice"), single(query, "maxPrice")),
    sort: sortValues.includes(sort) ? (sort as ProductSort) : "newest",
    inStock: single(query, "inStock") === "true",
    page: Number.isInteger(page) && page > 0 ? page : 0,
  };
}

function toParams(next: CatalogFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.category) params.set("category", next.category);
  if (next.franchise) params.set("franchise", next.franchise);
  if (next.minPrice) params.set("minPrice", next.minPrice);
  if (next.maxPrice) params.set("maxPrice", next.maxPrice);
  if (next.sort !== "newest") params.set("sort", next.sort);
  if (next.inStock) params.set("inStock", "true");
  if (next.page > 0) params.set("page", String(next.page));
  return params;
}

export function hiddenFields(filters: CatalogFilters, except: readonly string[]): [string, string][] {
  return [...toParams({ ...filters, page: 0 })].filter(([name]) => !except.includes(name));
}

export function catalogHref(filters: CatalogFilters, change: Partial<CatalogFilters>): string {
  const text = toParams({ ...filters, page: 0, ...change }).toString();
  return text ? `/catalog?${text}` : "/catalog";
}
