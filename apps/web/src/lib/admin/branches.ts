import { z } from "zod";

import type { CsvValue } from "./csv";
import { phoneField, requiredText, sortOrderField, textField } from "./fields";
import type { AdminBranch, BranchPayload } from "./types";

function coordinate(limit: number) {
  return z
    .string()
    .trim()
    .regex(/^-?\d{1,3}(?:[.,]\d{1,6})?$/, "Ədəd yazın, nöqtədən sonra ən çox 6 rəqəm")
    .refine((value) => Math.abs(Number(value.replace(",", "."))) <= limit, `−${limit} ilə ${limit} arasında olmalıdır`);
}

export const branchFormSchema = z.object({
  name: requiredText(160, "Filialın adını yazın"),
  city: requiredText(100, "Şəhəri yazın"),
  address: textField(255),
  latitude: coordinate(90),
  longitude: coordinate(180),
  phone: phoneField,
  openingHours: textField(120),
  sortOrder: sortOrderField,
  active: z.boolean(),
});

export type BranchFormValues = z.infer<typeof branchFormSchema>;

export function isBranchField(path: string): boolean {
  return Object.hasOwn(branchFormSchema.shape, path);
}

export function branchValues(branch: AdminBranch | null, nextSortOrder: number): BranchFormValues {
  return {
    name: branch?.name ?? "",
    city: branch?.city ?? "",
    address: branch?.address ?? "",
    latitude: branch ? String(branch.latitude) : "",
    longitude: branch ? String(branch.longitude) : "",
    phone: branch?.phone ?? "",
    openingHours: branch?.openingHours ?? "",
    sortOrder: String(branch?.sortOrder ?? nextSortOrder),
    active: branch?.active ?? true,
  };
}

export function branchPayload(values: BranchFormValues): BranchPayload {
  return {
    ...values,
    latitude: values.latitude.replace(",", "."),
    longitude: values.longitude.replace(",", "."),
    sortOrder: Number.parseInt(values.sortOrder, 10),
  };
}

export function branchCsv(rows: readonly AdminBranch[]): CsvValue[][] {
  return [
    ["Ad", "Şəhər", "Ünvan", "Enlik", "Uzunluq", "Telefon", "İş saatları", "Sıra", "Status"],
    ...rows.map((row) => [
      row.name,
      row.city,
      row.address,
      row.latitude,
      row.longitude,
      row.phone,
      row.openingHours,
      row.sortOrder,
      row.active ? "Aktiv" : "Gizli",
    ]),
  ];
}
