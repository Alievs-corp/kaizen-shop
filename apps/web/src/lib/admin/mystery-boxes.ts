import { z } from "zod";

import { accents } from "./categories";
import type { CsvValue } from "./csv";
import { localizedField, localizedValues, slugField, sortOrderField } from "./fields";
import { normalizePrice, priceField } from "./product-form";
import { textOf } from "./text";
import type { AdminMysteryBox, AdminProduct, MysteryBoxPayload, VariantRef } from "./types";

export const maxPoolSize = 200;

const maxItems = 20;
const maxWeight = 100;
const maxSeries = 1_000_000;

function wholeNumber(min: number, max: number) {
  return z
    .string()
    .trim()
    .refine(
      (value) => /^\d{1,7}$/.test(value) && Number(value) >= min && Number(value) <= max,
      `${min} ilə ${max} arasında tam ədəd yazın`,
    );
}

export const mysteryBoxFormSchema = z
  .object({
    name: localizedField(160, "Azərbaycan dilində ad yazın"),
    description: localizedField(2000),
    slug: slugField(160),
    franchiseId: z.string(),
    accent: z.enum(accents),
    images: z.array(z.string()).max(1),
    price: priceField,
    approximateValue: priceField,
    itemCount: wholeNumber(1, maxItems),
    seriesLimit: z.union([z.literal(""), wholeNumber(1, maxSeries)]),
    sortOrder: sortOrderField,
    active: z.boolean(),
    pool: z
      .array(
        z.object({
          variantId: z.string(),
          label: z.string(),
          price: z.string(),
          stock: z.number(),
          onSale: z.boolean(),
          weight: wholeNumber(1, maxWeight),
        }),
      )
      .max(maxPoolSize, `Hovuzda ən çox ${maxPoolSize} məhsul ola bilər`),
  })
  .superRefine((values, context) => {
    const needed = Number(values.itemCount);
    if (values.active && values.pool.length < needed) {
      context.addIssue({
        code: "custom",
        path: ["pool"],
        message: `Aktiv qutunun hovuzunda ən azı ${needed} məhsul olmalıdır`,
      });
    }
  });

export type MysteryBoxFormValues = z.infer<typeof mysteryBoxFormSchema>;

export type PoolEntry = MysteryBoxFormValues["pool"][number];

function poolLabel(name: string, variantName: string): string {
  return variantName ? `${name}, ${variantName}` : name;
}

function poolEntry(variant: VariantRef, weight: number): PoolEntry {
  return {
    variantId: variant.variantId,
    label: poolLabel(variant.name, variant.variantName),
    price: variant.price,
    stock: variant.stock,
    onSale: variant.onSale,
    weight: String(weight),
  };
}

export function poolEntries(product: AdminProduct, taken: ReadonlySet<string>): PoolEntry[] {
  return product.variants
    .filter((variant) => variant.active && !taken.has(variant.id))
    .map((variant) => ({
      variantId: variant.id,
      label: poolLabel(textOf(product.name), textOf(variant.name)),
      price: variant.price,
      stock: variant.stock,
      onSale: product.status === "ACTIVE",
      weight: "10",
    }));
}

export function mysteryBoxValues(box: AdminMysteryBox | null, nextSortOrder: number): MysteryBoxFormValues {
  return {
    name: localizedValues(box?.name),
    description: localizedValues(box?.description),
    slug: box?.slug ?? "",
    franchiseId: box?.franchiseId ?? "",
    accent: box?.accent ?? "sun",
    images: box?.imageUrl ? [box.imageUrl] : [],
    price: box?.price ?? "",
    approximateValue: box?.approximateValue ?? "",
    itemCount: String(box?.itemCount ?? 3),
    seriesLimit: box?.seriesLimit ? String(box.seriesLimit) : "",
    sortOrder: String(box?.sortOrder ?? nextSortOrder),
    active: box?.active ?? false,
    pool: (box?.pool ?? []).map(({ variant, weight }) => poolEntry(variant, weight)),
  };
}

export function mysteryBoxPayload(values: MysteryBoxFormValues): MysteryBoxPayload {
  const { images, ...rest } = values;
  return {
    ...rest,
    franchiseId: values.franchiseId || null,
    imageUrl: images[0] ?? null,
    price: normalizePrice(values.price),
    approximateValue: normalizePrice(values.approximateValue),
    itemCount: Number.parseInt(values.itemCount, 10),
    seriesLimit: values.seriesLimit ? Number.parseInt(values.seriesLimit, 10) : null,
    sortOrder: Number.parseInt(values.sortOrder, 10),
    pool: values.pool.map(({ variantId, weight }) => ({ variantId, weight: Number.parseInt(weight, 10) })),
  };
}

const formFields =
  /^(?:(?:name|description)\.(?:az|ru|en)|slug|franchiseId|accent|price|approximateValue|itemCount|seriesLimit|sortOrder|active|pool)$/;

export function isMysteryBoxField(path: string): boolean {
  return formFields.test(path);
}

export type BoxProblem = "soldOut" | "shortPool" | null;

export function boxProblem(box: AdminMysteryBox): BoxProblem {
  if (box.seriesLimit !== null && box.soldCount >= box.seriesLimit) return "soldOut";
  return box.availableItems < box.itemCount ? "shortPool" : null;
}

export const boxProblemLabels: Record<Exclude<BoxProblem, null>, string> = {
  soldOut: "Seriya bitib",
  shortPool: "Məhsul çatmır",
};

export function seriesText(box: AdminMysteryBox): string {
  return box.seriesLimit === null ? "Limitsiz" : `${box.soldCount} / ${box.seriesLimit}`;
}

export function mysteryBoxCsv(rows: readonly AdminMysteryBox[]): CsvValue[][] {
  return [
    [
      "Ad (az)",
      "Slug",
      "Qiymət (AZN)",
      "Təxmini dəyər (AZN)",
      "Məhsul sayı",
      "Seriya limiti",
      "Satılıb",
      "Hovuzda",
      "Stokda olan",
      "Status",
    ],
    ...rows.map((row) => [
      row.name.az,
      row.slug,
      row.price,
      row.approximateValue,
      row.itemCount,
      row.seriesLimit ?? "",
      row.soldCount,
      row.pool.length,
      row.availableItems,
      row.active ? "Aktiv" : "Gizli",
    ]),
  ];
}
