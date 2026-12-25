import type { ProductRequestSort } from "@/lib/api/types";

export const maxRequestName = 160;

export const maxRequestLink = 500;

export type RequestFilters = { q: string; sort: ProductRequestSort; page: number };

type RawQuery = Record<string, string | string[] | undefined>;

export function readRequestFilters(query: RawQuery): RequestFilters {
  const read = (key: string) => {
    const value = query[key];
    return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
  };
  const page = Number(read("page"));
  return {
    q: read("q").slice(0, maxRequestName),
    sort: read("sort") === "created_desc" ? "created_desc" : "votes_desc",
    page: Number.isInteger(page) && page > 0 ? page : 0,
  };
}

export function requestsHref(filters: RequestFilters, change: Partial<RequestFilters> = {}): string {
  const next = { ...filters, page: 0, ...change };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.sort !== "votes_desc") params.set("sort", next.sort);
  if (next.page > 0) params.set("page", String(next.page));
  const search = params.toString();
  return search ? `/wishlist?${search}` : "/wishlist";
}

export function normalizeLink(value: string): string | null {
  const text = value.trim();
  const address = /^https?:\/\//i.test(text) ? text : `https://${text}`;
  if (/\s/.test(text) || !URL.canParse(address)) return null;
  const url = new URL(address);
  if (url.username || url.password || !/[^.]\.[^.]/.test(url.hostname)) return null;
  return url.href;
}

export function linkHost(link: string): string {
  return URL.canParse(link) ? new URL(link).hostname.replace(/^www\./, "") : link;
}

export type RequestErrors = { name?: "nameMissing" | "nameLong"; link?: "linkInvalid" };

export function checkRequest(name: string, link: string) {
  const errors: RequestErrors = {};
  const cleanName = name.trim();
  if (!/[\p{L}\p{N}]/u.test(cleanName)) errors.name = "nameMissing";
  else if (cleanName.length > maxRequestName) errors.name = "nameLong";
  const cleanLink = link.trim() ? normalizeLink(link) : null;
  if (link.trim() && (!cleanLink || cleanLink.length > maxRequestLink)) errors.link = "linkInvalid";
  return { errors, body: { name: cleanName, link: cleanLink } };
}
