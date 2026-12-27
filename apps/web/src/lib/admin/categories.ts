import { z } from "zod";

import type { Accent } from "@/lib/api/types";

import type { CsvValue } from "./csv";
import { textOf } from "./text";
import type { AdminCategory, CategoryPayload, LocalizedText } from "./types";

export const accents = ["cobalt", "sakura", "sun", "mint"] as const satisfies readonly Accent[];

export const accentLabels: Record<Accent, string> = {
  cobalt: "Kobalt",
  sakura: "Sakura",
  sun: "Günəş",
  mint: "Nanə",
};

function isImageAddress(value: string): boolean {
  return value === "" || /^https?:\/\/\S+$/.test(value) || /^\/(?!\/)\S*$/.test(value);
}

const textLength = "Ən çox 160 simvol ola bilər";

export const categoryFormSchema = z.object({
  name: z.object({
    az: z.string().trim().min(1, "Azərbaycan dilində ad yazın").max(160, textLength),
    ru: z.string().trim().max(160, textLength),
    en: z.string().trim().max(160, textLength),
  }),
  slug: z
    .string()
    .trim()
    .max(160, textLength)
    .regex(/^(?:[a-z0-9]+(?:-[a-z0-9]+)*)?$/, "Yalnız kiçik latın hərfləri, rəqəm və tire işlədin"),
  parentId: z.string(),
  accent: z.enum(accents),
  imageUrl: z
    .string()
    .trim()
    .max(500, "Ən çox 500 simvol ola bilər")
    .refine(isImageAddress, "Tam ünvan (https) və ya kök yolu (/) yazın"),
  sortOrder: z
    .string()
    .trim()
    .regex(/^\d{1,6}$/, "0 və ya müsbət tam ədəd yazın"),
  active: z.boolean(),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

export type CategoryField =
  | "name.az"
  | "name.ru"
  | "name.en"
  | "slug"
  | "parentId"
  | "accent"
  | "imageUrl"
  | "sortOrder"
  | "active";

export function toFormValues(category: AdminCategory | null, nextSortOrder: number): CategoryFormValues {
  return {
    name: {
      az: category?.name.az ?? "",
      ru: category?.name.ru ?? "",
      en: category?.name.en ?? "",
    },
    slug: category?.slug ?? "",
    parentId: category?.parentId ?? "",
    accent: category?.accent ?? "cobalt",
    imageUrl: category?.imageUrl ?? "",
    sortOrder: String(category?.sortOrder ?? nextSortOrder),
    active: category?.active ?? true,
  };
}

export function toPayload(values: CategoryFormValues): CategoryPayload {
  return {
    slug: values.slug,
    name: values.name,
    parentId: values.parentId || null,
    accent: values.accent,
    imageUrl: values.imageUrl || null,
    sortOrder: Number.parseInt(values.sortOrder, 10),
    active: values.active,
  };
}

const serverFields: Record<string, CategoryField> = {
  name: "name.az",
  "name.az": "name.az",
  "name.ru": "name.ru",
  "name.en": "name.en",
  slug: "slug",
  parentId: "parentId",
  accent: "accent",
  imageUrl: "imageUrl",
  sortOrder: "sortOrder",
  active: "active",
};

export function saveErrorFields(error: {
  status: number;
  message: string;
  fields: Record<string, string>;
}): Record<string, string> {
  if (error.status !== 409 || !/\bslug\b/i.test(error.message)) return error.fields;
  return { ...error.fields, slug: "Bu slug artıq istifadə olunur" };
}

export function mapFieldErrors(fields: Record<string, string>) {
  const mapped: [CategoryField, string][] = [];
  const unmapped: string[] = [];
  for (const [key, message] of Object.entries(fields)) {
    const field = Object.hasOwn(serverFields, key) ? serverFields[key] : undefined;
    if (field) mapped.push([field, message]);
    else unmapped.push(`${key}: ${message}`);
  }
  return { mapped, unmapped };
}

export function excludedParentIds(categories: readonly AdminCategory[], id: string): Set<string> {
  const excluded = new Set([id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const category of categories) {
      if (category.parentId && excluded.has(category.parentId) && !excluded.has(category.id)) {
        excluded.add(category.id);
        grew = true;
      }
    }
  }
  return excluded;
}

export function categoryCsv(
  rows: readonly AdminCategory[],
  all: readonly AdminCategory[],
): CsvValue[][] {
  const names = new Map(all.map((category) => [category.id, textOf(category.name)]));
  return [
    ["Ad (az)", "Ad (ru)", "Ad (en)", "Slug", "Üst kateqoriya", "Vurğu rəngi", "Sıra", "Status", "Məhsul sayı"],
    ...rows.map((row) => [
      row.name.az,
      row.name.ru,
      row.name.en,
      row.slug,
      row.parentId ? (names.get(row.parentId) ?? "") : "",
      accentLabels[row.accent],
      row.sortOrder,
      row.active ? "Aktiv" : "Gizli",
      row.productCount,
    ]),
  ];
}

export function categoryOptions<Item extends { id: string; parentId: string | null; name: string | LocalizedText }>(
  categories: readonly Item[],
  valueOf: (category: Item) => string,
): { value: string; label: string }[] {
  const names = new Map(categories.map((category) => [category.id, textOf(category.name)]));
  return categories
    .map((category) => {
      const parent = names.get(category.parentId ?? "");
      const name = textOf(category.name);
      return { value: valueOf(category), label: parent ? `${parent} / ${name}` : name };
    })
    .sort((left, right) => left.label.localeCompare(right.label, "az"));
}
