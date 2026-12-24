import type { ProductSort } from "@/lib/api/types";

export type CatalogFilters = {
  q: string;
  category?: string;
  franchise?: string;
  sort: ProductSort;
  inStock: boolean;
  page: number;
};

const sortValues: readonly string[] = ["newest", "popular", "price_asc", "price_desc"];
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

export function readCatalogFilters(query: Query): CatalogFilters {
  const sort = single(query, "sort");
  const page = Number.parseInt(single(query, "page"), 10);
  return {
    q: single(query, "q").trim().slice(0, 80),
    category: slug(query, "category"),
    franchise: slug(query, "franchise"),
    sort: sortValues.includes(sort) ? (sort as ProductSort) : "newest",
    inStock: single(query, "inStock") === "true",
    page: Number.isInteger(page) && page > 0 ? page : 0,
  };
}

export function catalogHref(filters: CatalogFilters, change: Partial<CatalogFilters>): string {
  const next = { ...filters, page: 0, ...change };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.category) params.set("category", next.category);
  if (next.franchise) params.set("franchise", next.franchise);
  if (next.sort !== "newest") params.set("sort", next.sort);
  if (next.inStock) params.set("inStock", "true");
  if (next.page > 0) params.set("page", String(next.page));
  const text = params.toString();
  return text ? `/catalog?${text}` : "/catalog";
}
