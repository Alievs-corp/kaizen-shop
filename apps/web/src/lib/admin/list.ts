import { fold } from "./text";

export type ListQuery = {
  search: string;
  sort: { id: string; desc: boolean } | null;
  page: number;
  size: number;
};

export type ListFields<Row> = {
  search: (row: Row) => readonly string[];
  sort: Record<string, (row: Row) => string | number>;
};

export type ListResult<Row> = { rows: Row[]; matched: Row[]; page: number };

function compare(left: string | number, right: string | number): number {
  if (typeof left === "number" && typeof right === "number") return left - right;
  return String(left).localeCompare(String(right), "az");
}

export function queryRows<Row>(
  rows: readonly Row[],
  query: ListQuery,
  fields: ListFields<Row>,
): ListResult<Row> {
  const needle = fold(query.search);
  const matched = needle
    ? rows.filter((row) => fields.search(row).some((text) => fold(text).includes(needle)))
    : [...rows];
  const read = query.sort ? fields.sort[query.sort.id] : undefined;
  if (read) {
    const direction = query.sort?.desc ? -1 : 1;
    matched.sort((left, right) => compare(read(left), read(right)) * direction);
  }
  const lastPage = Math.max(0, Math.ceil(matched.length / query.size) - 1);
  const page = Math.min(Math.max(0, query.page), lastPage);
  return { rows: matched.slice(page * query.size, (page + 1) * query.size), matched, page };
}

export type Visibility = "active" | "hidden";

export const visibilityOptions: { value: Visibility; label: string }[] = [
  { value: "active", label: "Aktiv" },
  { value: "hidden", label: "Gizli" },
];

export type PagedQuery = { q: string; sort: { id: string; desc: boolean } | null; page: number; size: number };

export function pagedParams({ q, sort, page, size }: PagedQuery, columns: Record<string, string>) {
  const column = sort && Object.hasOwn(columns, sort.id) ? columns[sort.id] : undefined;
  return {
    page,
    size,
    ...(q ? { q } : {}),
    ...(column ? { sort: `${column}_${sort?.desc ? "desc" : "asc"}` } : {}),
  };
}
