import { describe, expect, it } from "vitest";

import { commissionFormSchema, commissionPayload, commissionValues, filledRows } from "./commission";
import {
  payoutFormSchema,
  payoutPayload,
  sellerEntryCsv,
  sellerEntryParams,
  sellerMoneyPath,
  type SellerEntry,
} from "./seller-money";

describe("commission form", () => {
  const rates = { defaultPercent: "10.00", categories: [{ categoryId: "b", percent: "0.00" }] };

  it("keeps a zero rate apart from an empty one", () => {
    const values = commissionValues(rates, ["a", "b"]);
    expect(values.categories.map(({ percent }) => percent)).toEqual(["", "0.00"]);
    expect(filledRows(values)).toEqual([1]);
    expect(commissionPayload(values)).toEqual(rates);
  });

  it("accepts 0 to 100 only", () => {
    const parse = (defaultPercent: string) => commissionFormSchema.safeParse({ defaultPercent, categories: [] }).success;
    expect(["0", "12,5", "100"].every(parse)).toBe(true);
    expect(["", "-1", "100.01", "abc"].some(parse)).toBe(false);
  });
});

describe("payouts", () => {
  it("needs a positive amount and a note", () => {
    expect(payoutFormSchema.safeParse({ amount: "0", note: "15" }).success).toBe(false);
    expect(payoutFormSchema.safeParse({ amount: "5", note: " " }).success).toBe(false);
    expect(payoutPayload({ amount: "5,50", note: "15" }, "r")).toEqual({ requestId: "r", amount: "5.50", note: "15" });
  });
});

describe("seller entries", () => {
  it("asks the seller's own address unless an administrator chose a seller", () => {
    expect(sellerMoneyPath(null)).toBe("seller");
    expect(sellerMoneyPath("a/b")).toBe("admin/sellers/a%2Fb");
  });

  it("builds the query and the export", () => {
    const sort = { id: "amount", desc: true };
    expect(sellerEntryParams({ q: "12", kind: "SALE", sort, page: 0, size: 20 })).toEqual({
      page: 0,
      size: 20,
      q: "12",
      sort: "amount_desc",
      kind: "SALE",
    });
    const entry: SellerEntry = {
      id: "e",
      kind: "PAYOUT",
      amount: "-5.00",
      goods: "0.00",
      commission: "0.00",
      orderNumber: null,
      note: "15",
      cancelled: true,
      createdAt: "2026-12-24T10:05:00Z",
    };
    expect(sellerEntryCsv([entry])[1]).toEqual([
      "24.12.2026, 14:05",
      "Ödəniş",
      null,
      "0.00",
      "0.00",
      "-5.00",
      "15",
      "Ləğv edilib",
    ]);
  });
});
