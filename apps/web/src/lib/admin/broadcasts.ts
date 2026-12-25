import { z } from "zod";

import type { CsvValue } from "./csv";
import { localizedField, localizedValues } from "./fields";
import { formatDateTime } from "./format";
import type { LocalizedInput, LocalizedText, ProductSorting } from "./types";

export type BroadcastChannel = "SMS" | "IN_APP";

export type BroadcastStatus = "DRAFT" | "SENDING" | "SENT" | "CANCELLED";

export type DeliveryCounts = {
  total: number;
  pending: number;
  sent: number;
  skipped: number;
  failed: number;
  unconfirmed: number;
};

export type AdminBroadcast = {
  id: string;
  kind: "NEWS" | "NEW_PRODUCT";
  channel: BroadcastChannel;
  status: BroadcastStatus;
  title: LocalizedText;
  text: LocalizedText;
  product: { id: string; slug: string; name: string; imageUrl: string | null; active: boolean } | null;
  deliveries: DeliveryCounts;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
};

export type BroadcastPayload = { channel: BroadcastChannel; title: LocalizedInput; text: LocalizedInput };

export type Audience = { sms: number; inApp: number; newProducts: number; smsAvailable: boolean };

export type BroadcastFilter = { q: string; status: BroadcastStatus | ""; channel: BroadcastChannel | "" };

export type BroadcastListArgs = BroadcastFilter & { sort: ProductSorting | null; page: number; size: number };

export const smsLimit = 300;

export const channelLabels: Record<BroadcastChannel, string> = { SMS: "SMS", IN_APP: "Sayt daxilində" };

export const broadcastStatusLabels: Record<BroadcastStatus, string> = {
  DRAFT: "Qaralama",
  SENDING: "Göndərilir",
  SENT: "Göndərilib",
  CANCELLED: "Dayandırılıb",
};

export const channelOptions = (Object.keys(channelLabels) as BroadcastChannel[]).map((value) => ({
  value,
  label: channelLabels[value],
}));

export const broadcastStatusOptions = (Object.keys(broadcastStatusLabels) as BroadcastStatus[]).map((value) => ({
  value,
  label: broadcastStatusLabels[value],
}));

const contentLanguages = ["az", "ru", "en"] as const;

export const broadcastFormSchema = z
  .object({
    channel: z.enum(["SMS", "IN_APP"]),
    title: localizedField(120),
    text: localizedField(1000, "Azərbaycan dilində mətni yazın"),
  })
  .superRefine((values, context) => {
    if (values.channel === "IN_APP" && !values.title.az) {
      context.addIssue({ code: "custom", path: ["title", "az"], message: "Azərbaycan dilində başlığı yazın" });
    }
    if (values.channel !== "SMS") return;
    for (const locale of contentLanguages) {
      if (values.text[locale].length > smsLimit) {
        context.addIssue({
          code: "custom",
          path: ["text", locale],
          message: `SMS ən çox ${smsLimit} simvol ola bilər`,
        });
      }
    }
  });

export type BroadcastFormValues = z.infer<typeof broadcastFormSchema>;

const formFields = new Set([
  "channel",
  ...["title", "text"].flatMap((field) => contentLanguages.map((locale) => `${field}.${locale}`)),
]);

export function isBroadcastField(path: string): boolean {
  return formFields.has(path);
}

export function broadcastValues(broadcast: AdminBroadcast | null): BroadcastFormValues {
  return {
    channel: broadcast?.channel ?? "IN_APP",
    title: localizedValues(broadcast?.title),
    text: localizedValues(broadcast?.text),
  };
}

const singleByteText = /^[A-Za-z0-9 \r\n@£$¥èéùìòÇØøÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ!"#¤%&'()*+,\-./:;<=>?¡ÄÖÑÜ§¿äöñüà]*$/;

export function smsParts(text: string): number {
  if (text.length === 0) return 0;
  const [single, joined] = singleByteText.test(text) ? [160, 153] : [70, 67];
  return text.length <= single ? 1 : Math.ceil(text.length / joined);
}

export function broadcastName(broadcast: AdminBroadcast): string {
  if (broadcast.kind === "NEW_PRODUCT") return `Yeni məhsul: ${broadcast.product?.name ?? "—"}`;
  return broadcast.title.az || broadcast.text.az;
}

const sortKeys: Record<string, string> = {
  title: "title",
  channel: "channel",
  status: "status",
  createdAt: "created",
  startedAt: "started",
};

export function broadcastParams({ q, status, channel, sort, page, size }: BroadcastListArgs) {
  const sortKey = sort && Object.hasOwn(sortKeys, sort.id) ? sortKeys[sort.id] : undefined;
  return {
    page,
    size,
    ...(q ? { q } : {}),
    ...(status ? { status } : {}),
    ...(channel ? { channel } : {}),
    ...(sortKey ? { sort: `${sortKey}_${sort?.desc ? "desc" : "asc"}` } : {}),
  };
}

export function broadcastCsv(rows: readonly AdminBroadcast[]): CsvValue[][] {
  return [
    [
      "Bildiriş",
      "Mətn",
      "Kanal",
      "Status",
      "Alıcı",
      "Göndərilib",
      "Gözləyir",
      "Ötürülüb",
      "Getməyib",
      "Təsdiqsiz",
      "Yaradılıb",
      "Başlayıb",
      "Bitib",
    ],
    ...rows.map((row) => [
      broadcastName(row),
      row.text.az,
      channelLabels[row.channel],
      broadcastStatusLabels[row.status],
      row.deliveries.total,
      row.deliveries.sent,
      row.deliveries.pending,
      row.deliveries.skipped,
      row.deliveries.failed,
      row.deliveries.unconfirmed,
      formatDateTime(row.createdAt),
      row.startedAt ? formatDateTime(row.startedAt) : "",
      row.finishedAt ? formatDateTime(row.finishedAt) : "",
    ]),
  ];
}
