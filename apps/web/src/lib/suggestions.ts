import type { SearchSuggestions } from "@/lib/api/types";

export type SuggestionOption =
  | { kind: "category" | "universe"; href: string; name: string }
  | { kind: "product"; href: string; name: string; price: string; imageUrl: string | null };

export function suggestionOptions(found: SearchSuggestions): SuggestionOption[] {
  return [
    ...found.categories.map(({ slug, name }) => ({
      kind: "category" as const,
      href: `/catalog?category=${slug}`,
      name,
    })),
    ...found.franchises.map(({ slug, name }) => ({
      kind: "universe" as const,
      href: `/catalog?franchise=${slug}`,
      name,
    })),
    ...found.products.map(({ slug, name, price, imageUrl }) => ({
      kind: "product" as const,
      href: `/product/${slug}`,
      name,
      price,
      imageUrl,
    })),
  ];
}
