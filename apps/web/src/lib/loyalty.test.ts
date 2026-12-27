import { describe, expect, it } from "vitest";

import type { RankStep } from "@/lib/api/types";
import { discountText, formatChange, rankProgress, reachableRanks, referralProblem } from "@/lib/loyalty";

const ranks: RankStep[] = [
  { rank: "KOHAI", threshold: "0.00", extraPercent: "0.00" },
  { rank: "SENPAI", threshold: "100.00", extraPercent: "1.00" },
  { rank: "SENSEI", threshold: "300.00", extraPercent: "2.00" },
  { rank: "SHOGUN", threshold: null, extraPercent: "0.00" },
];

describe("rankProgress", () => {
  it("measures the way from the current rank to the next", () => {
    expect(rankProgress({ rank: "KOHAI", spentTotal: "0.00", toNextRank: "100.00" }, ranks)).toBe(0);
    expect(rankProgress({ rank: "SENPAI", spentTotal: "150.00", toNextRank: "150.00" }, ranks)).toBe(25);
    expect(rankProgress({ rank: "SENPAI", spentTotal: "299.99", toNextRank: "0.01" }, ranks)).toBe(99);
  });

  it("is full at the top and never negative after refunds", () => {
    expect(rankProgress({ rank: "SENSEI", spentTotal: "500.00", toNextRank: null }, ranks)).toBe(100);
    expect(rankProgress({ rank: "KOHAI", spentTotal: "-10.00", toNextRank: "110.00" }, ranks)).toBe(0);
  });

  it("leaves out ranks nobody can reach yet", () => {
    expect(reachableRanks({ ranks }).map((step) => step.rank)).toEqual(["KOHAI", "SENPAI", "SENSEI"]);
  });
});

describe("loyalty texts", () => {
  it("shows the direction of a change", () => {
    expect(formatChange("5.50")).toBe("+5.50");
    expect(formatChange("-5.50")).toBe("-5.50");
    expect(formatChange("0.00")).toBe("0");
  });

  it("writes a discount as a percentage or an amount", () => {
    expect(discountText({ discountType: "PERCENT", discountValue: "10.00" })).toBe("-10%");
    expect(discountText({ discountType: "AMOUNT", discountValue: "7.50" })).toBe("-7.50 ₼");
  });
});

describe("referralProblem", () => {
  it("tells the refusals of the API apart", () => {
    const refused = (status: number, reason: string, fields = {}) =>
      referralProblem({ status, reason, fields });
    expect(refused(400, "Validation failed", { code: "Unknown referral code" })).toBe("codeUnknown");
    expect(refused(400, "Validation failed", { code: "This is your own code" })).toBe("codeOwn");
    expect(refused(409, "A referral code works only before the first purchase")).toBe("tooLate");
    expect(refused(409, "You invited this customer")).toBe("mutual");
    expect(refused(409, "A referral code was already used")).toBe("alreadyInvited");
    expect(refused(429, "Too many requests")).toBe("tooMany");
    expect(refused(502, "Service unavailable")).toBe("failed");
  });
});
