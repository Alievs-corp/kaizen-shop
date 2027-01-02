import { bakuParts } from "@/lib/dates";

export { bakuParts, formatDateTime } from "@/lib/dates";

export function dateStamp(date: Date = new Date()): string {
  const { day, month, year } = bakuParts(date);
  return `${year}-${month}-${day}`;
}

export function formatCount(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

export function initials(name: string | null, fallback: string): string {
  const letters = (name ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("");
  return (letters || fallback.slice(-2)).toLocaleUpperCase("az");
}

export function contactOf(person: { phone: string | null; email: string | null } | null): string {
  return person?.phone || person?.email || "";
}
