const bakuDay = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Baku",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export function formatDay(value: string): string {
  return bakuDay.format(new Date(value)).replaceAll("/", ".");
}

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
