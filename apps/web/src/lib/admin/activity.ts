import { z } from "zod";

import type {
  AdminEvent,
  AdminGiveaway,
  AdminNews,
  AdminParticipant,
  EventKind,
  EventPayload,
  GiveawayKind,
  GiveawayPayload,
  Look,
  NewsPayload,
} from "./activity-types";
import { fromBakuInput, isBakuInput, toBakuInput } from "./baku-time";
import { accents } from "./categories";
import type { CsvValue } from "./csv";
import { localizedField, localizedValues, slugField } from "./fields";
import { formatDateTime } from "./format";

export type StatusTone = "neutral" | "outline" | "success" | "warning" | "danger";

export type RecordStatus<Id extends string> = { id: Id; label: string; tone: StatusTone };

export const eventKinds = ["MEETUP", "FESTIVAL", "SCREENING"] as const satisfies readonly EventKind[];

export const eventKindLabels: Record<EventKind, string> = {
  MEETUP: "Görüş",
  FESTIVAL: "Festival",
  SCREENING: "Film nümayişi",
};

export const giveawayKinds = ["GIVEAWAY", "CONTEST"] as const satisfies readonly GiveawayKind[];

export const giveawayKindLabels: Record<GiveawayKind, string> = {
  GIVEAWAY: "Hədiyyə çəkilişi",
  CONTEST: "Müsabiqə",
};

export const eventStatuses = {
  open: { id: "open", label: "Qeydiyyat açıqdır", tone: "success" },
  full: { id: "full", label: "Yer yoxdur", tone: "warning" },
  closed: { id: "closed", label: "Qeydiyyat bağlıdır", tone: "warning" },
  past: { id: "past", label: "Keçib", tone: "outline" },
  cancelled: { id: "cancelled", label: "Ləğv edilib", tone: "danger" },
  hidden: { id: "hidden", label: "Gizli", tone: "neutral" },
} as const satisfies Record<string, RecordStatus<string>>;

export type EventStatusId = keyof typeof eventStatuses;

export function eventStatus(
  event: Pick<AdminEvent, "active" | "cancelled" | "endsAt" | "registrationClosesAt" | "capacity" | "registeredCount">,
  now: number,
): RecordStatus<EventStatusId> {
  if (!event.active) return eventStatuses.hidden;
  if (event.cancelled) return eventStatuses.cancelled;
  if (Date.parse(event.endsAt) < now) return eventStatuses.past;
  if (Date.parse(event.registrationClosesAt) <= now) return eventStatuses.closed;
  if (event.capacity !== null && event.registeredCount >= event.capacity) return eventStatuses.full;
  return eventStatuses.open;
}

export const giveawayStatuses = {
  upcoming: { id: "upcoming", label: "Hələ başlamayıb", tone: "neutral" },
  open: { id: "open", label: "İştirak açıqdır", tone: "success" },
  closed: { id: "closed", label: "Qalib seçilməyib", tone: "warning" },
  drawn: { id: "drawn", label: "Qaliblər seçilib", tone: "outline" },
  hidden: { id: "hidden", label: "Gizli", tone: "neutral" },
} as const satisfies Record<string, RecordStatus<string>>;

export type GiveawayStatusId = keyof typeof giveawayStatuses;

export function giveawayStatus(
  giveaway: Pick<AdminGiveaway, "active" | "opensAt" | "closesAt" | "drawnAt">,
  now: number,
): RecordStatus<GiveawayStatusId> {
  if (giveaway.drawnAt) return giveawayStatuses.drawn;
  if (Date.parse(giveaway.closesAt) <= now) return giveawayStatuses.closed;
  if (!giveaway.active) return giveawayStatuses.hidden;
  if (Date.parse(giveaway.opensAt) > now) return giveawayStatuses.upcoming;
  return giveawayStatuses.open;
}

export const newsStatuses = {
  published: { id: "published", label: "Dərc olunub", tone: "success" },
  scheduled: { id: "scheduled", label: "Planlaşdırılıb", tone: "warning" },
  hidden: { id: "hidden", label: "Gizli", tone: "neutral" },
} as const satisfies Record<string, RecordStatus<string>>;

export type NewsStatusId = keyof typeof newsStatuses;

export function newsStatus(post: Pick<AdminNews, "active" | "publishedAt">, now: number): RecordStatus<NewsStatusId> {
  if (!post.active) return newsStatuses.hidden;
  return Date.parse(post.publishedAt) > now ? newsStatuses.scheduled : newsStatuses.published;
}

export function statusOptions<Id extends string>(statuses: Record<Id, RecordStatus<Id>>): { value: Id; label: string }[] {
  return Object.values<RecordStatus<Id>>(statuses).map(({ id, label }) => ({ value: id, label }));
}

export const dateField = z.string().refine(isBakuInput, "Tarix və saatı seçin");

export const lookFields = {
  slug: slugField(160),
  accent: z.enum(accents),
  imageUrl: z.string(),
  active: z.boolean(),
};

export const titleField = localizedField(160, "Azərbaycan dilində başlıq yazın");

export function wholeNumber(max: number, optional = false) {
  return z
    .string()
    .trim()
    .refine(
      (value) => (optional && value === "") || (/^\d{1,6}$/.test(value) && Number(value) >= 1 && Number(value) <= max),
      `1 ilə ${max} arasında tam ədəd yazın`,
    );
}

export const eventFormSchema = z
  .object({
    ...lookFields,
    kind: z.enum(eventKinds),
    title: titleField,
    summary: localizedField(300),
    description: localizedField(5000),
    place: localizedField(255, "Azərbaycan dilində məkanı yazın"),
    startsAt: dateField,
    endsAt: dateField,
    registrationClosesAt: dateField,
    capacity: wholeNumber(100_000, true),
    cancelled: z.boolean(),
  })
  .refine((values) => values.endsAt > values.startsAt, {
    path: ["endsAt"],
    message: "Bitmə vaxtı başlama vaxtından sonra olmalıdır",
  })
  .refine((values) => values.registrationClosesAt <= values.startsAt, {
    path: ["registrationClosesAt"],
    message: "Qeydiyyat tədbir başlayandan gec bağlana bilməz",
  });

export type EventFormValues = z.infer<typeof eventFormSchema>;

export function lookValues(record: Look | null) {
  return {
    slug: record?.slug ?? "",
    accent: record?.accent ?? ("cobalt" as const),
    imageUrl: record?.imageUrl ?? "",
    active: record?.active ?? true,
  };
}

export function eventValues(event: AdminEvent | null): EventFormValues {
  return {
    ...lookValues(event),
    kind: event?.kind ?? "MEETUP",
    title: localizedValues(event?.title),
    summary: localizedValues(event?.summary),
    description: localizedValues(event?.description),
    place: localizedValues(event?.place),
    startsAt: toBakuInput(event?.startsAt),
    endsAt: toBakuInput(event?.endsAt),
    registrationClosesAt: toBakuInput(event?.registrationClosesAt),
    capacity: event?.capacity ? String(event.capacity) : "",
    cancelled: event?.cancelled ?? false,
  };
}

export function eventPayload(values: EventFormValues): EventPayload {
  return {
    ...values,
    imageUrl: values.imageUrl || null,
    startsAt: fromBakuInput(values.startsAt),
    endsAt: fromBakuInput(values.endsAt),
    registrationClosesAt: fromBakuInput(values.registrationClosesAt),
    capacity: values.capacity ? Number.parseInt(values.capacity, 10) : null,
  };
}

export const giveawayFormSchema = z
  .object({
    ...lookFields,
    kind: z.enum(giveawayKinds),
    title: titleField,
    prize: localizedField(255, "Azərbaycan dilində mükafatı yazın"),
    rules: localizedField(5000),
    opensAt: dateField,
    closesAt: dateField,
    winnerCount: wholeNumber(100),
  })
  .refine((values) => values.closesAt > values.opensAt, {
    path: ["closesAt"],
    message: "Bitmə vaxtı başlama vaxtından sonra olmalıdır",
  });

export type GiveawayFormValues = z.infer<typeof giveawayFormSchema>;

export function giveawayValues(giveaway: AdminGiveaway | null): GiveawayFormValues {
  return {
    ...lookValues(giveaway),
    kind: giveaway?.kind ?? "GIVEAWAY",
    title: localizedValues(giveaway?.title),
    prize: localizedValues(giveaway?.prize),
    rules: localizedValues(giveaway?.rules),
    opensAt: toBakuInput(giveaway?.opensAt),
    closesAt: toBakuInput(giveaway?.closesAt),
    winnerCount: String(giveaway?.winnerCount ?? 1),
  };
}

export function giveawayPayload(values: GiveawayFormValues): GiveawayPayload {
  return {
    ...values,
    imageUrl: values.imageUrl || null,
    opensAt: fromBakuInput(values.opensAt),
    closesAt: fromBakuInput(values.closesAt),
    winnerCount: Number.parseInt(values.winnerCount, 10),
  };
}

export const newsFormSchema = z.object({
  ...lookFields,
  title: titleField,
  summary: localizedField(300),
  body: localizedField(10_000, "Azərbaycan dilində mətn yazın"),
  publishedAt: dateField,
});

export type NewsFormValues = z.infer<typeof newsFormSchema>;

export function newsValues(post: AdminNews | null, now: string): NewsFormValues {
  return {
    ...lookValues(post),
    title: localizedValues(post?.title),
    summary: localizedValues(post?.summary),
    body: localizedValues(post?.body),
    publishedAt: toBakuInput(post?.publishedAt ?? now),
  };
}

export function newsPayload(values: NewsFormValues): NewsPayload {
  return { ...values, imageUrl: values.imageUrl || null, publishedAt: fromBakuInput(values.publishedAt) };
}

export function fieldOf(values: object): (path: string) => boolean {
  return (path) => {
    let current: unknown = values;
    for (const key of path.split(".")) {
      if (typeof current !== "object" || current === null || !Object.hasOwn(current, key)) return false;
      current = (current as Record<string, unknown>)[key];
    }
    return typeof current !== "object";
  };
}

export const titleHeaders = ["Başlıq (az)", "Başlıq (ru)", "Başlıq (en)"];

export function titleCells({ title }: { title: AdminNews["title"] }): CsvValue[] {
  return [title.az, title.ru, title.en];
}

export function eventCsv(rows: readonly AdminEvent[], now: number): CsvValue[][] {
  return [
    [...titleHeaders, "Növ", "Məkan", "Başlayır", "Bitir", "Qeydiyyat bağlanır", "Yer sayı", "Qeydiyyat", "Status"],
    ...rows.map((row) => [
      ...titleCells(row),
      eventKindLabels[row.kind],
      row.place.az,
      formatDateTime(row.startsAt),
      formatDateTime(row.endsAt),
      formatDateTime(row.registrationClosesAt),
      row.capacity,
      row.registeredCount,
      eventStatus(row, now).label,
    ]),
  ];
}

export function giveawayCsv(rows: readonly AdminGiveaway[], now: number): CsvValue[][] {
  return [
    [...titleHeaders, "Növ", "Mükafat", "Başlayır", "Bitir", "Qalib sayı", "İştirakçı", "Qaliblər seçilib", "Status"],
    ...rows.map((row) => [
      ...titleCells(row),
      giveawayKindLabels[row.kind],
      row.prize.az,
      formatDateTime(row.opensAt),
      formatDateTime(row.closesAt),
      row.winnerCount,
      row.entryCount,
      row.drawnAt ? formatDateTime(row.drawnAt) : "",
      giveawayStatus(row, now).label,
    ]),
  ];
}

export function newsCsv(rows: readonly AdminNews[], now: number): CsvValue[][] {
  return [
    [...titleHeaders, "Slug", "Dərc tarixi", "Status"],
    ...rows.map((row) => [
      ...titleCells(row),
      row.slug,
      formatDateTime(row.publishedAt),
      newsStatus(row, now).label,
    ]),
  ];
}

export function registrationCsv(rows: readonly AdminParticipant[]): CsvValue[][] {
  return [
    ["Ad", "Telefon", "E-poçt", "Qeydiyyat vaxtı"],
    ...rows.map((row) => [row.name, row.phone, row.email, formatDateTime(row.createdAt)]),
  ];
}

export function entryCsv(rows: readonly AdminParticipant[]): CsvValue[][] {
  return [
    ["İştirak nömrəsi", "Ad", "Telefon", "E-poçt", "Cavab", "Vaxt", "Qalib"],
    ...rows.map((row) => [
      row.id,
      row.name,
      row.phone,
      row.email,
      row.answer,
      formatDateTime(row.createdAt),
      row.won ? "Bəli" : "Xeyr",
    ]),
  ];
}
