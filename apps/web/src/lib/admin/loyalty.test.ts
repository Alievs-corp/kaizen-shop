import { describe, expect, it } from "vitest";

import type { LoyaltyProgramme } from "@/lib/api/types";

import {
  adjustmentFormSchema,
  adjustmentPayload,
  bonusAccountCsv,
  bonusAccountParams,
  rulesFormSchema,
  rulesPayload,
  rulesValues,
} from "./loyalty";

const rules: LoyaltyProgramme = {
  active: true,
  earnPercent: "5.00",
  maxSpendPercent: "30.00",
  minSpendTotal: "0.00",
  referrerBonus: "5.00",
  refereeBonus: "5.00",
  ranks: [
    { rank: "KOHAI", threshold: "0.00", extraPercent: "0.00" },
    { rank: "SENPAI", threshold: "300.00", extraPercent: "1.00" },
    { rank: "SENSEI", threshold: null, extraPercent: "2.00" },
    { rank: "SHOGUN", threshold: "3000.00", extraPercent: "3.00" },
  ],
};

function problems(result: ReturnType<typeof rulesFormSchema.safeParse>) {
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
}

function withThreshold(index: number, threshold: string) {
  const values = rulesValues(rules);
  return { ...values, ranks: values.ranks.map((step, at) => (at === index ? { ...step, threshold } : step)) };
}

describe("loyalty rules form", () => {
  it("returns the same rules when nothing was changed", () => {
    expect(rulesPayload(rulesFormSchema.parse(rulesValues(rules)))).toEqual(rules);
  });

  it("sends an empty threshold as null and a comma as a dot", () => {
    const payload = rulesPayload({ ...withThreshold(1, ""), earnPercent: "7,5" });
    expect(payload.ranks[1]?.threshold).toBeNull();
    expect(payload.earnPercent).toMatch(/^7\.50?$/);
  });

  it("wants every threshold above the last reachable one", () => {
    expect(problems(rulesFormSchema.safeParse(withThreshold(3, "300")))).toEqual(["ranks.3.threshold"]);
    expect(problems(rulesFormSchema.safeParse(withThreshold(1, "0")))).toEqual(["ranks.1.threshold"]);
    expect(problems(rulesFormSchema.safeParse(withThreshold(3, "300.01")))).toEqual([]);
  });

  it("refuses percentages above 100 and broken amounts", () => {
    const values = { ...rulesValues(rules), earnPercent: "100.01", minSpendTotal: "-1", refereeBonus: "" };
    expect(problems(rulesFormSchema.safeParse(values))).toEqual([
      "earnPercent",
      "minSpendTotal",
      "refereeBonus",
    ]);
  });
});

describe("bonus adjustment form", () => {
  it.each(["5", "-5.50", "0,01", "999999.99"])("accepts %s", (amount) => {
    expect(adjustmentFormSchema.safeParse({ amount, note: "Üzr" }).success).toBe(true);
  });

  it.each(["", "0", "-0.00", "1.234", "1000000", "+5", "abc"])("refuses %j", (amount) => {
    expect(adjustmentFormSchema.safeParse({ amount, note: "Üzr" }).success).toBe(false);
  });

  it("needs a reason", () => {
    expect(adjustmentFormSchema.safeParse({ amount: "5", note: " " }).success).toBe(false);
  });

  it("keeps the sign and the request id", () => {
    const payload = adjustmentPayload({ amount: "-5,50", note: "Səhv" }, "request");
    expect(payload).toEqual({ requestId: "request", amount: "-5.50", note: "Səhv" });
  });
});

describe("bonus accounts", () => {
  it("maps table columns to the sort names of the API", () => {
    const page = { page: 0, size: 20 };
    expect(bonusAccountParams({ q: "", sort: { id: "spentTotal", desc: true }, ...page })).toEqual({
      ...page,
      sort: "spent_desc",
    });
    expect(bonusAccountParams({ q: "Aysel", sort: { id: "name", desc: false }, ...page })).toEqual({
      ...page,
      q: "Aysel",
    });
  });

  it("exports balances as the API sent them", () => {
    const [, row] = bonusAccountCsv([
      {
        userId: "1",
        name: null,
        phone: "+994500000000",
        email: null,
        balance: "-3.10",
        spentTotal: "120.00",
        rank: "KOHAI",
        updatedAt: "2026-12-01T10:00:00Z",
      },
    ]);
    expect(row?.slice(0, 5)).toEqual([null, "+994500000000", null, "-3.10", "120.00"]);
  });
});
