import type { MysteryBox, NamedRef, OwnMysteryBox, RevealedItem } from "@/lib/api/types";
import { comparePrices } from "@/lib/money";

export const mixedTheme = "mixed";

export type BoxSort = "featured" | "price_asc" | "price_desc";

export type BoxFilters = { theme?: string; sort: BoxSort };

export type BoxState = "available" | "soldOut" | "unavailable";

type Query = Record<string, string | string[] | undefined>;

const slugPattern = /^[a-z0-9-]{1,180}$/;

function single(query: Query, key: string): string {
  const value = query[key];
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export function readBoxFilters(query: Query): BoxFilters {
  const theme = single(query, "theme");
  const sort = single(query, "sort");
  return {
    theme: slugPattern.test(theme) ? theme : undefined,
    sort: sort === "price_asc" || sort === "price_desc" ? sort : "featured",
  };
}

export function boxesHref(filters: BoxFilters, change: Partial<BoxFilters>): string {
  const next = { ...filters, ...change };
  const params = new URLSearchParams();
  if (next.theme) params.set("theme", next.theme);
  if (next.sort !== "featured") params.set("sort", next.sort);
  const text = params.toString();
  return text ? `/mystery-box?${text}` : "/mystery-box";
}

export function selectBoxes(boxes: readonly MysteryBox[], { theme, sort }: BoxFilters): MysteryBox[] {
  const matching = boxes.filter((box) => !theme || (box.theme?.slug ?? mixedTheme) === theme);
  if (sort === "featured") return matching;
  const direction = sort === "price_asc" ? 1 : -1;
  return matching.sort((first, second) => direction * comparePrices(first.price, second.price));
}

export function boxThemes(boxes: readonly MysteryBox[], mixedName: string): Omit<NamedRef, "id">[] {
  const themes = new Map(boxes.flatMap(({ theme }) => (theme ? [[theme.slug, theme.name] as const] : [])));
  if (boxes.some((box) => !box.theme)) themes.set(mixedTheme, mixedName);
  return [...themes].map(([slug, name]) => ({ slug, name }));
}

export function boxState({ available, remaining }: Pick<MysteryBox, "available" | "remaining">): BoxState {
  if (remaining === 0) return "soldOut";
  return available ? "available" : "unavailable";
}

export function revealedItems({ status, items }: Pick<OwnMysteryBox, "status" | "items">): RevealedItem[] | null {
  return status === "DELIVERED" && items && items.length > 0 ? items : null;
}
