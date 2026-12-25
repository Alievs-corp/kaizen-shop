import { bakuParts } from "./format";

const localPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

const bakuOffset = "+04:00";

export function toBakuInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const { year, month, day, hour, minute } = bakuParts(date);
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

export function isBakuInput(value: string): boolean {
  return localPattern.test(value) && !Number.isNaN(Date.parse(`${value}:00${bakuOffset}`));
}

export function fromBakuInput(value: string): string {
  return new Date(`${value}:00${bakuOffset}`).toISOString();
}
