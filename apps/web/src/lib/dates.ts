const bakuDay = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Baku",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export function formatDay(value: string): string {
  return bakuDay.format(new Date(value)).replaceAll("/", ".");
}
