import { z } from "zod";

import { normalizePhone } from "@/lib/phone";
import type { Address, Permission, Role } from "@/lib/api/types";

import { permissionLabels, permissions } from "./access";
import { isAdminApiError } from "./api/errors";
import { roleLabels } from "./auth";
import type { CsvValue } from "./csv";
import { requiredText } from "./fields";
import { formatDateTime } from "./format";
import type { ProductSorting } from "./types";

export type AccountStatus = "ACTIVE" | "BLOCKED";

export type StaffRole = Extract<Role, "STAFF" | "ADMIN">;

export type StaffMember = {
  id: string;
  phone: string;
  name: string | null;
  role: StaffRole;
  status: AccountStatus;
  permissions: Permission[];
  createdAt: string;
};

export type CustomerRow = {
  id: string;
  phone: string | null;
  email: string | null;
  name: string | null;
  status: AccountStatus;
  locale: string;
  createdAt: string;
};

export type CustomerDetail = CustomerRow & { addresses: Address[] };

type ListArgs = { q: string; status: AccountStatus | ""; sort: ProductSorting | null; page: number; size: number };

export type CustomerListArgs = ListArgs;

export type StaffListArgs = ListArgs & { role: StaffRole | "" };

export type StaffUpdate = { name: string; role: StaffRole; status: AccountStatus; permissions: Permission[] };

export type StaffCreate = Omit<StaffUpdate, "status"> & { phone: string };

export const accountStatusLabels: Record<AccountStatus, string> = { ACTIVE: "Aktiv", BLOCKED: "Bloklanıb" };

export const accountStatuses = Object.keys(accountStatusLabels) as AccountStatus[];

export const accountStatusOptions = accountStatuses.map((value) => ({ value, label: accountStatusLabels[value] }));

export const staffRoles: StaffRole[] = ["STAFF", "ADMIN"];

export const staffRoleOptions = staffRoles.map((value) => ({ value, label: roleLabels[value] }));

export const languageLabels: Record<string, string> = { az: "Azərbaycanca", ru: "Rusca", en: "İngiliscə" };

const sortKeys: Record<string, string> = {
  name: "name",
  phone: "phone",
  email: "email",
  role: "role",
  status: "status",
  createdAt: "created",
};

export function accountParams({ q, status, sort, page, size, role }: ListArgs & { role?: StaffRole | "" }) {
  const sortKey = sort && Object.hasOwn(sortKeys, sort.id) ? sortKeys[sort.id] : undefined;
  return {
    page,
    size,
    ...(q ? { q } : {}),
    ...(role ? { role } : {}),
    ...(status ? { status } : {}),
    ...(sortKey ? { sort: `${sortKey}_${sort?.desc ? "desc" : "asc"}` } : {}),
  };
}

export function permissionSummary(member: Pick<StaffMember, "role" | "permissions">): string {
  if (member.role === "ADMIN") return "Bütün bölmələr";
  const names = permissions.filter((item) => member.permissions.includes(item)).map((item) => permissionLabels[item].label);
  return names.length > 0 ? names.join(", ") : "Yalnız idarə paneli";
}

export function staffCsv(rows: readonly StaffMember[]): CsvValue[][] {
  return [
    ["Ad", "Telefon", "Rol", "Status", "İcazələr", "Yaradılıb"],
    ...rows.map((row) => [
      row.name,
      row.phone,
      roleLabels[row.role],
      accountStatusLabels[row.status],
      permissionSummary(row),
      formatDateTime(row.createdAt),
    ]),
  ];
}

export function customerCsv(rows: readonly CustomerRow[]): CsvValue[][] {
  return [
    ["Ad", "E-poçt", "Telefon", "Status", "Dil", "Qeydiyyat"],
    ...rows.map((row) => [
      row.name,
      row.email,
      row.phone,
      accountStatusLabels[row.status],
      languageLabels[row.locale] ?? row.locale,
      formatDateTime(row.createdAt),
    ]),
  ];
}

export const staffFormSchema = z.object({
  phone: z
    .string()
    .refine((value) => normalizePhone(value) !== null, "Nömrəni +994 50 123 45 67 formatında yazın"),
  name: requiredText(120, "Adı yazın"),
  role: z.enum(["STAFF", "ADMIN"]),
  status: z.enum(["ACTIVE", "BLOCKED"]),
  permissions: z.array(z.enum(permissions)),
});

export type StaffFormValues = z.infer<typeof staffFormSchema>;

const formFields = new Set(Object.keys(staffFormSchema.shape));

export function isStaffField(path: string): boolean {
  return formFields.has(path);
}

export function staffValues(member: StaffMember | null): StaffFormValues {
  return {
    phone: member?.phone ?? "",
    name: member?.name ?? "",
    role: member?.role ?? "STAFF",
    status: member?.status ?? "ACTIVE",
    permissions: member?.role === "STAFF" ? member.permissions : [],
  };
}

export function staffUpdate({ name, role, status, permissions: granted }: StaffFormValues): StaffUpdate {
  return { name, role, status, permissions: role === "STAFF" ? granted : [] };
}

export function staffCreate(values: StaffFormValues): StaffCreate {
  const { name, role, permissions: granted } = staffUpdate(values);
  return { phone: normalizePhone(values.phone) ?? values.phone, name, role, permissions: granted };
}

const conflicts: Record<string, string> = {
  "This phone number already belongs to a staff or seller account":
    "Bu nömrə artıq əməkdaş və ya satıcı hesabına aiddir.",
  "This account is blocked": "Bu nömrənin hesabı bloklanıb, ona icazə vermək olmur.",
  "You cannot change your own access": "Öz icazələrinizi dəyişə bilməzsiniz. Bunu başqa administrator etməlidir.",
};

export function staffConflict(error: unknown): string | null {
  if (!isAdminApiError(error) || error.status !== 409) return null;
  return Object.hasOwn(conflicts, error.message) ? (conflicts[error.message] ?? null) : null;
}
