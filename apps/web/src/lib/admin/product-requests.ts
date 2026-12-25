import type { ProductRequestStatus } from "@/lib/api/types";

import type { CsvValue } from "./csv";
import { formatDateTime } from "./format";
import type { AdminProductRequest, ProductRequestListArgs } from "./types";

export const productRequestStatusLabels: Record<ProductRequestStatus, string> = {
  PENDING: "Yoxlanılır",
  APPROVED: "Siyahıda",
  REJECTED: "Rədd edilib",
  FULFILLED: "Satışda",
};

export const productRequestStatuses = Object.keys(productRequestStatusLabels) as ProductRequestStatus[];

const sortKeys: Record<string, string> = {
  name: "name",
  voteCount: "votes",
  status: "status",
  createdAt: "created",
};

export function productRequestParams({ q, status, sort, page, size }: ProductRequestListArgs) {
  const sortKey = sort && Object.hasOwn(sortKeys, sort.id) ? sortKeys[sort.id] : undefined;
  return {
    page,
    size,
    ...(q ? { q } : {}),
    ...(status ? { status } : {}),
    ...(sortKey ? { sort: `${sortKey}_${sort?.desc ? "desc" : "asc"}` } : {}),
  };
}

export function productRequestCsv(rows: readonly AdminProductRequest[]): CsvValue[][] {
  return [
    ["Məhsul", "Səslər", "Status", "Link", "Müəllif", "Satışdakı məhsul", "Göndərilib"],
    ...rows.map((row) => [
      row.name,
      row.voteCount,
      productRequestStatusLabels[row.status],
      row.link,
      row.authorName,
      row.product?.name,
      formatDateTime(row.createdAt),
    ]),
  ];
}
