import type { Address, AddressInput, BonusStanding, Rank } from "@/lib/api/types";
import { normalizePhone } from "@/lib/phone";

export const maxAddresses = 10;

export const rankNames: Record<Rank, string> = {
  KOHAI: "Kohai",
  SENPAI: "Senpai",
  SENSEI: "Sensei",
  SHOGUN: "Shogun",
};

export function hasBonuses({ active, balance }: Pick<BonusStanding, "active" | "balance">): boolean {
  return active || Number(balance) !== 0;
}

export const addressLimits = { label: 60, recipientName: 120, phone: 30, city: 80, line: 250, note: 250 } as const;

export type AddressField = keyof typeof addressLimits;

export type AddressValues = Record<AddressField, string> & { isDefault: boolean };

export type AddressErrors = Partial<Record<AddressField, "missing" | "phoneInvalid">>;

export function addressValues(address: Address | null): AddressValues {
  return {
    label: address?.label ?? "",
    recipientName: address?.recipientName ?? "",
    phone: address?.phone ?? "",
    city: address?.city ?? "",
    line: address?.line ?? "",
    note: address?.note ?? "",
    isDefault: address?.isDefault ?? false,
  };
}

export function checkAddress(values: AddressValues): { errors: AddressErrors; body: AddressInput } {
  const errors: AddressErrors = {};
  for (const field of ["recipientName", "city", "line"] as const) {
    if (!values[field].trim()) errors[field] = "missing";
  }
  const phone = normalizePhone(values.phone);
  if (!phone) errors.phone = values.phone.trim() ? "phoneInvalid" : "missing";
  return {
    errors,
    body: {
      label: values.label.trim() || null,
      recipientName: values.recipientName.trim(),
      phone: phone ?? "",
      city: values.city.trim(),
      line: values.line.trim(),
      note: values.note.trim() || null,
      isDefault: values.isDefault,
    },
  };
}

const browsers: [RegExp, string][] = [
  [/Edg(?:e|A|iOS)?\//, "Edge"],
  [/OPR\/|Opera/, "Opera"],
  [/YaBrowser\//, "Yandex Browser"],
  [/SamsungBrowser\//, "Samsung Internet"],
  [/Firefox\/|FxiOS\//, "Firefox"],
  [/Chrome\/|CriOS\//, "Chrome"],
  [/Safari\//, "Safari"],
];

const systems: [RegExp, string][] = [
  [/iPhone/, "iPhone"],
  [/iPad/, "iPad"],
  [/Android/, "Android"],
  [/Windows/, "Windows"],
  [/Macintosh|Mac OS X/, "macOS"],
  [/Linux/, "Linux"],
];

export function isMobileDevice(userAgent: string | null): boolean {
  return /Mobi|Android|iPad/.test(userAgent ?? "");
}

export function describeDevice(userAgent: string | null): string | null {
  if (!userAgent) return null;
  const find = (list: [RegExp, string][]) => list.find(([pattern]) => pattern.test(userAgent))?.[1];
  return [find(browsers), find(systems)].filter(Boolean).join(", ") || null;
}
