const bakuDay = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Baku",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const bakuMoment = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Baku",
  weekday: "short",
  day: "numeric",
  month: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export type Weekday = (typeof weekdays)[number];

export type BakuMoment = { day: number; month: number; year: number; weekday: Weekday; time: string };

export function bakuMomentOf(value: string): BakuMoment {
  const parts = bakuMoment.formatToParts(new Date(value));
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return {
    day: Number(read("day")),
    month: Number(read("month")),
    year: Number(read("year")),
    weekday: weekdays.find((weekday) => weekday === read("weekday")) ?? "Mon",
    time: `${read("hour")}:${read("minute")}`,
  };
}

const longestEvening = 12 * 60 * 60 * 1000;

export function isOneOuting(start: string, end: string): boolean {
  return formatDay(start) === formatDay(end) || Date.parse(end) - Date.parse(start) < longestEvening;
}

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
