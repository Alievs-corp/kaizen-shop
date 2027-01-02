import { z } from "zod";

import { dateField, lookFields, lookValues, titleCells, titleField, titleHeaders, wholeNumber, type RecordStatus } from "./activity";
import type { AdminQuest, AdminSubmission, QuestPayload, SubmissionListArgs, SubmissionStatus } from "./activity-types";
import { fromBakuInput, toBakuInput } from "./baku-time";
import type { CsvValue } from "./csv";
import { localizedField, localizedValues } from "./fields";
import { formatDateTime } from "./format";
import { normalizePrice } from "./product-form";

export const maxReason = 300;

export const submissionStatusLabels: Record<SubmissionStatus, string> = {
  PENDING: "Yoxlanılır",
  APPROVED: "Bonus verilib",
  REJECTED: "Rədd edilib",
};

export const submissionStatuses = Object.keys(submissionStatusLabels) as SubmissionStatus[];

export const questStatuses = {
  upcoming: { id: "upcoming", label: "Hələ başlamayıb", tone: "neutral" },
  open: { id: "open", label: "Açıqdır", tone: "success" },
  full: { id: "full", label: "Bonuslar bitib", tone: "warning" },
  closed: { id: "closed", label: "Bitib", tone: "outline" },
  hidden: { id: "hidden", label: "Gizli", tone: "neutral" },
} as const satisfies Record<string, RecordStatus<string>>;

export type QuestStatusId = keyof typeof questStatuses;

export function questStatus(
  quest: Pick<AdminQuest, "active" | "opensAt" | "closesAt" | "maxWinners" | "approvedCount">,
  now: number,
): RecordStatus<QuestStatusId> {
  if (!quest.active) return questStatuses.hidden;
  if (Date.parse(quest.opensAt) > now) return questStatuses.upcoming;
  if (Date.parse(quest.closesAt) <= now) return questStatuses.closed;
  if (quest.maxWinners !== null && quest.approvedCount >= quest.maxWinners) return questStatuses.full;
  return questStatuses.open;
}

const rewardPattern = /^\d{1,4}(?:[.,]\d{1,2})?$/;

export const questFormSchema = z
  .object({
    ...lookFields,
    title: titleField,
    description: localizedField(5000),
    reward: z
      .string()
      .trim()
      .refine((value) => rewardPattern.test(value) && /[1-9]/.test(value), "0.01 ilə 9999.99 arasında yazın, məsələn 5.00"),
    opensAt: dateField,
    closesAt: dateField,
    maxWinners: wholeNumber(100_000, true),
  })
  .refine((values) => values.closesAt > values.opensAt, {
    path: ["closesAt"],
    message: "Bitmə vaxtı başlama vaxtından sonra olmalıdır",
  });

export type QuestFormValues = z.infer<typeof questFormSchema>;

export function questValues(quest: AdminQuest | null): QuestFormValues {
  return {
    ...lookValues(quest),
    title: localizedValues(quest?.title),
    description: localizedValues(quest?.description),
    reward: quest?.reward ?? "",
    opensAt: toBakuInput(quest?.opensAt),
    closesAt: toBakuInput(quest?.closesAt),
    maxWinners: quest?.maxWinners ? String(quest.maxWinners) : "",
  };
}

export function questPayload(values: QuestFormValues): QuestPayload {
  return {
    ...values,
    imageUrl: values.imageUrl || null,
    reward: normalizePrice(values.reward),
    opensAt: fromBakuInput(values.opensAt),
    closesAt: fromBakuInput(values.closesAt),
    maxWinners: values.maxWinners ? Number.parseInt(values.maxWinners, 10) : null,
  };
}

const sortKeys: Record<string, string> = { submittedAt: "submitted", status: "status", reward: "reward" };

export function submissionParams({ q, status, sort, page, size }: Omit<SubmissionListArgs, "questId">) {
  const sortKey = sort && Object.hasOwn(sortKeys, sort.id) ? sortKeys[sort.id] : undefined;
  return {
    page,
    size,
    ...(q ? { q } : {}),
    ...(status ? { status } : {}),
    ...(sortKey ? { sort: `${sortKey}_${sort?.desc ? "desc" : "asc"}` } : {}),
  };
}

export function questCsv(rows: readonly AdminQuest[], now: number): CsvValue[][] {
  return [
    [...titleHeaders, "Bonus", "Başlayır", "Bitir", "Bonus sayı", "Bonus alıb", "Yoxlanılır", "Status"],
    ...rows.map((row) => [
      ...titleCells(row),
      row.reward,
      formatDateTime(row.opensAt),
      formatDateTime(row.closesAt),
      row.maxWinners,
      row.approvedCount,
      row.pendingCount,
      questStatus(row, now).label,
    ]),
  ];
}

export function submissionCsv(rows: readonly AdminSubmission[]): CsvValue[][] {
  return [
    ["Ad", "Telefon", "E-poçt", "Cavab", "Bonus", "Status", "Səbəb", "Göndərilib", "Yoxlayan", "Yoxlanılıb"],
    ...rows.map((row) => [
      row.name,
      row.phone,
      row.email,
      row.answer,
      row.reward,
      submissionStatusLabels[row.status],
      row.reason,
      formatDateTime(row.submittedAt),
      row.reviewerName,
      row.reviewedAt ? formatDateTime(row.reviewedAt) : "",
    ]),
  ];
}
