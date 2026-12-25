import { describe, expect, it } from "vitest";

import { bulkFormSchema, bulkPayload, type BulkFormValues } from "./bulk";

const untouched: BulkFormValues = { priceMode: "KEEP", priceValue: "", stockMode: "KEEP", stockValue: "" };

function problems(change: Partial<BulkFormValues>): string[] {
  const result = bulkFormSchema.safeParse({ ...untouched, ...change });
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
}

describe("bulk update", () => {
  it("needs at least one change", () => {
    expect(problems({})).toEqual(["priceMode"]);
  });

  it("checks each value against its mode", () => {
    expect(problems({ priceMode: "SET", priceValue: "0" })).toEqual(["priceValue"]);
    expect(problems({ priceMode: "DECREASE_PERCENT", priceValue: "100" })).toEqual(["priceValue"]);
    expect(problems({ priceMode: "INCREASE_PERCENT", priceValue: "150" })).toEqual([]);
    expect(problems({ stockMode: "SET", stockValue: "-1" })).toEqual(["stockValue"]);
    expect(problems({ stockMode: "ADD", stockValue: "-3" })).toEqual([]);
    expect(problems({ stockMode: "ADD", stockValue: "0" })).toEqual(["stockValue"]);
  });

  it("sends only what changes and leaves the arithmetic to the server", () => {
    expect(bulkPayload(["a"], { ...untouched, priceMode: "INCREASE_PERCENT", priceValue: "7,5" })).toEqual({
      productIds: ["a"],
      price: { mode: "INCREASE_PERCENT", value: "7.5" },
      stock: null,
    });
  });
});
