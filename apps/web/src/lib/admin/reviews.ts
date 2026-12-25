import type { ReviewStatus } from "@/lib/api/types";

import type { CsvValue } from "./csv";
import { formatDateTime } from "./format";
import type { AdminReview, ReviewListArgs, ReviewTarget } from "./types";

export const maxReplyText = 2000;

export const reviewStatusLabels: Record<ReviewStatus, string> = {
  PENDING: "Yoxlanılır",
  APPROVED: "Dərc olunub",
  REJECTED: "Rədd edilib",
};

export const reviewStatuses = Object.keys(reviewStatusLabels) as ReviewStatus[];

export const reviewTargetLabels: Record<ReviewTarget, string> = { PRODUCT: "Məhsul", STORE: "Mağaza" };

export const reviewTargets = Object.keys(reviewTargetLabels) as ReviewTarget[];

const sortKeys: Record<string, string> = { rating: "rating", status: "status", createdAt: "created" };

export function reviewParams({ q, status, target, rating, sort, page, size }: ReviewListArgs) {
  const sortKey = sort && Object.hasOwn(sortKeys, sort.id) ? sortKeys[sort.id] : undefined;
  return {
    page,
    size,
    ...(q ? { q } : {}),
    ...(status ? { status } : {}),
    ...(target ? { target } : {}),
    ...(rating ? { rating } : {}),
    ...(sortKey ? { sort: `${sortKey}_${sort?.desc ? "desc" : "asc"}` } : {}),
  };
}

export function reviewSubject({ target, product }: Pick<AdminReview, "target" | "product">): string {
  return target === "STORE" ? reviewTargetLabels.STORE : (product?.name ?? "Silinmiş məhsul");
}

export function reviewCsv(rows: readonly AdminReview[]): CsvValue[][] {
  return [
    ["Nə haqqında", "Müəllif", "Qiymət", "Rəy", "Şəkil sayı", "Alış təsdiqlənib", "Status", "Cavab", "Göndərilib"],
    ...rows.map((row) => [
      reviewSubject(row),
      row.authorName,
      row.rating,
      row.text,
      row.photos.length,
      row.verifiedPurchase ? "Bəli" : "Xeyr",
      reviewStatusLabels[row.status],
      row.reply?.text,
      formatDateTime(row.createdAt),
    ]),
  ];
}
