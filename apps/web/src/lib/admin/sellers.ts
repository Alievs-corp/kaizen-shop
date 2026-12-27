import { z } from "zod";

import { normalizePhone } from "@/lib/phone";

import { staffConflict, staffFormSchema } from "./accounts";
import { isAdminApiError } from "./api/errors";
import type { CsvValue } from "./csv";
import { requiredText } from "./fields";
import { formatDateTime } from "./format";
import { pagedParams, type PagedQuery } from "./list";
import type { SellerRef } from "./types";

export type AdminSeller = {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  owner: { id: string; phone: string; name: string | null } | null;
  productCount: number;
  createdAt: string;
  updatedAt: string;
};

export type SellerActivity = "ACTIVE" | "INACTIVE";

export type SellerListArgs = PagedQuery & { active: SellerActivity | "" };

export type SellerCreate = { phone: string; name: string };

export type SellerUpdate = { name: string; active: boolean };

export const sellerActivityLabels: Record<SellerActivity, string> = { ACTIVE: "Aktiv", INACTIVE: "Aktiv deyil" };

export const sellerActivityOptions = (Object.keys(sellerActivityLabels) as SellerActivity[]).map((value) => ({
  value,
  label: sellerActivityLabels[value],
}));

const columns = { name: "name", productCount: "products", createdAt: "created" };

export function sellerParams({ active, ...page }: SellerListArgs) {
  return { ...pagedParams(page, columns), ...(active ? { active: active === "ACTIVE" } : {}) };
}

export function sellerCsv(rows: readonly AdminSeller[]): CsvValue[][] {
  return [
    ["Mağaza", "Slug", "Sahibi", "Telefon", "Status", "Məhsul sayı", "Yaradılıb"],
    ...rows.map((row) => [
      row.name,
      row.slug,
      row.owner?.name ?? null,
      row.owner?.phone ?? null,
      sellerActivityLabels[row.active ? "ACTIVE" : "INACTIVE"],
      row.productCount,
      formatDateTime(row.createdAt),
    ]),
  ];
}

const nameField = requiredText(160, "Mağazanın adını yazın");

export const sellerCreateSchema = z.object({ phone: staffFormSchema.shape.phone, name: nameField });

export const sellerUpdateSchema = z.object({ name: nameField, active: z.boolean() });

export type SellerCreateValues = z.infer<typeof sellerCreateSchema>;

export type SellerUpdateValues = z.infer<typeof sellerUpdateSchema>;

export function sellerCreate({ phone, name }: SellerCreateValues): SellerCreate {
  return { phone: normalizePhone(phone) ?? phone, name };
}

export function sellerUpdate({ name, active }: SellerUpdateValues): SellerUpdate {
  return { name, active };
}

export function sellerConflict(error: unknown): string | null {
  if (!isAdminApiError(error) || error.status !== 409) return null;
  return (
    staffConflict(error) ??
    "Bu nömrədən satıcı hesabı yaratmaq olmur: nömrə artıq əməkdaşa və ya satıcıya aiddir, yaxud hesab bloklanıb."
  );
}

export function sellerChoices(sellers: readonly AdminSeller[], current: SellerRef | null) {
  const choices = sellers.map(({ id, name, active }) => ({
    value: id,
    label: active ? name : `${name} (aktiv deyil)`,
  }));
  if (!current || choices.some((choice) => choice.value === current.id)) return choices;
  return [{ value: current.id, label: current.name }, ...choices];
}

export function sellerProductsPath(id: string): string {
  return `/admin/products?sellerId=${encodeURIComponent(id)}`;
}
