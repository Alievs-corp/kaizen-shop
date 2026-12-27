import type { Page } from "@/lib/api/types";

import type { CsvValue } from "./csv";
import { formatDateTime } from "./format";
import { textOf } from "./text";
import type { AdminProductRow, ProductListArgs, ProductStatus } from "./types";

export const productStatusLabels: Record<ProductStatus, string> = {
  DRAFT: "Qaralama",
  ACTIVE: "Aktiv",
  ARCHIVED: "Arxivdə",
};

export const productStatuses = Object.keys(productStatusLabels) as ProductStatus[];

export const lowStockLimit = 5;

const sortKeys: Record<string, string> = {
  name: "name",
  category: "category",
  franchise: "franchise",
  price: "price",
  stock: "stock",
  status: "status",
  updatedAt: "updated",
};

export function productParams({ q, category, status, sellerId, sort, page, size }: ProductListArgs) {
  const sortKey = sort && Object.hasOwn(sortKeys, sort.id) ? sortKeys[sort.id] : undefined;
  return {
    page,
    size,
    ...(q ? { q } : {}),
    ...(category ? { category } : {}),
    ...(status ? { status } : {}),
    ...(sellerId ? { sellerId } : {}),
    ...(sortKey ? { sort: `${sortKey}_${sort?.desc ? "desc" : "asc"}` } : {}),
  };
}

export async function collectPages<Row>(
  loadPage: (page: number) => Promise<Page<Row>>,
  pageLimit = 500,
): Promise<Row[]> {
  const rows: Row[] = [];
  for (let page = 0; page < pageLimit; page += 1) {
    const result = await loadPage(page);
    rows.push(...result.content);
    if (page + 1 >= result.totalPages || result.content.length === 0) return rows;
  }
  throw new Error("Export exceeds the page limit");
}

export function productCsv(rows: readonly AdminProductRow[]): CsvValue[][] {
  return [
    ["Ad", "Slug", "Kateqoriya", "Anime", "Satıcı", "Qiymət (AZN)", "Stok", "Status", "Dəyişib"],
    ...rows.map((row) => [
      textOf(row.name),
      row.slug,
      textOf(row.categoryName),
      textOf(row.franchiseName),
      row.seller?.name ?? "",
      row.price,
      row.stock,
      productStatusLabels[row.status],
      formatDateTime(row.updatedAt),
    ]),
  ];
}
