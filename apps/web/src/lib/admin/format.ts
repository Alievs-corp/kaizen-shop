const bakuClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Baku",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function bakuParts(date: Date) {
  return Object.fromEntries(bakuClock.formatToParts(date).map((part) => [part.type, part.value]));
}

export function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const { day, month, year, hour, minute } = bakuParts(date);
  return `${day}.${month}.${year}, ${hour}:${minute}`;
}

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
