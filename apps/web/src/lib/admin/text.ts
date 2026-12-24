import type { LocalizedText } from "./types";

export function textOf(value: string | LocalizedText | null | undefined): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value.az || value.ru || value.en || "";
}

export function fold(value: string): string {
  return value.toLocaleLowerCase("az").replaceAll("ı", "i").trim();
}
