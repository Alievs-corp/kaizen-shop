import { describe, expect, it } from "vitest";

import { queryRows, type ListFields, type ListQuery } from "./list";

type Row = { name: string; order: number };

const rows: Row[] = [
  { name: "İşıq", order: 3 },
  { name: "Fiqurlar", order: 1 },
  { name: "Şəkillər", order: 2 },
];

const fields: ListFields<Row> = {
  search: (row) => [row.name],
  sort: { name: (row) => row.name, order: (row) => row.order },
};

const base: ListQuery = { search: "", sort: null, page: 0, size: 10 };

describe("queryRows", () => {
  it("searches without caring about case or dotted letters", () => {
    expect(queryRows(rows, { ...base, search: "ışıq" }, fields).rows).toEqual([rows[0]]);
    expect(queryRows(rows, { ...base, search: "FIQ" }, fields).rows).toEqual([rows[1]]);
  });

  it("sorts numbers and Azerbaijani text in both directions", () => {
    const byOrder = queryRows(rows, { ...base, sort: { id: "order", desc: false } }, fields);
    expect(byOrder.rows.map((row) => row.order)).toEqual([1, 2, 3]);
    const byName = queryRows(rows, { ...base, sort: { id: "name", desc: true } }, fields);
    expect(byName.rows.map((row) => row.name)).toEqual(["Şəkillər", "İşıq", "Fiqurlar"]);
  });

  it("pages the matches and clamps a page that no longer exists", () => {
    const result = queryRows(rows, { ...base, page: 5, size: 2 }, fields);
    expect(result.page).toBe(1);
    expect(result.rows).toEqual([rows[2]]);
    expect(result.matched).toHaveLength(3);
  });

  it("does not reorder the source rows", () => {
    queryRows(rows, { ...base, sort: { id: "order", desc: false } }, fields);
    expect(rows.map((row) => row.order)).toEqual([3, 1, 2]);
  });
});
