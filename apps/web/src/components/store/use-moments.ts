import { useTranslations } from "next-intl";

import { bakuMomentOf, isOneOuting } from "@/lib/dates";

export function useMoments() {
  const t = useTranslations("moments");

  function day(value: string) {
    const { day, month, year } = bakuMomentOf(value);
    return t("day", { day: String(day), month: t(`months.${month}`), year: String(year) });
  }

  function moment(value: string) {
    const { weekday, time } = bakuMomentOf(value);
    return t("moment", { day: day(value), weekday: t(`weekdays.${weekday}`), time });
  }

  function range(start: string, end: string) {
    if (isOneOuting(start, end)) return t("sameDay", { start: moment(start), end: bakuMomentOf(end).time });
    return t("manyDays", { start: moment(start), end: moment(end) });
  }

  function sticker(value: string) {
    const { day, month } = bakuMomentOf(value);
    return { day: String(day), month: t(`shortMonths.${month}`) };
  }

  return { day, moment, range, sticker, zone: t("zone") };
}
