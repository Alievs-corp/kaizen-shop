const day = new Intl.DateTimeFormat("ru", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Asia/Baku",
});

export function formatDay(value: string): string {
  return day.format(new Date(value));
}
