import { z } from "zod";

import { accentLabels, accents } from "./categories";
import type { CsvValue } from "./csv";
import { localizedField, localizedValues, slugField, sortOrderField } from "./fields";
import type { AdminFranchise, FranchisePayload } from "./types";

export const franchiseFormSchema = z.object({
  name: localizedField(160, "Azərbaycan dilində ad yazın"),
  slug: slugField(160),
  accent: z.enum(accents),
  sortOrder: sortOrderField,
  active: z.boolean(),
});

export type FranchiseFormValues = z.infer<typeof franchiseFormSchema>;

const formFields = new Set(["name.az", "name.ru", "name.en", "slug", "accent", "sortOrder", "active"]);

export function isFranchiseField(path: string): boolean {
  return formFields.has(path);
}

export function franchiseValues(franchise: AdminFranchise | null, nextSortOrder: number): FranchiseFormValues {
  return {
    name: localizedValues(franchise?.name),
    slug: franchise?.slug ?? "",
    accent: franchise?.accent ?? "cobalt",
    sortOrder: String(franchise?.sortOrder ?? nextSortOrder),
    active: franchise?.active ?? true,
  };
}

export function franchisePayload(values: FranchiseFormValues): FranchisePayload {
  return { ...values, sortOrder: Number.parseInt(values.sortOrder, 10) };
}

export function franchiseCsv(rows: readonly AdminFranchise[]): CsvValue[][] {
  return [
    ["Ad (az)", "Ad (ru)", "Ad (en)", "Slug", "Vurğu rəngi", "Sıra", "Status", "Məhsul sayı"],
    ...rows.map((row) => [
      row.name.az,
      row.name.ru,
      row.name.en,
      row.slug,
      accentLabels[row.accent],
      row.sortOrder,
      row.active ? "Aktiv" : "Gizli",
      row.productCount,
    ]),
  ];
}
