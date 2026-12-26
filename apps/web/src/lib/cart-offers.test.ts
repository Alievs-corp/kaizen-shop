import { describe, expect, it } from "vitest";

import type { OfferProblem } from "@/lib/api/types";
import {
  bonusNote,
  certificateProblemKey,
  hasOffers,
  noOffers,
  offersBody,
  parseOffers,
  promoProblemKey,
  quoteFailure,
  readBonusAmount,
} from "@/lib/cart-offers";
import az from "@/messages/az.json";

const problems: OfferProblem[] = [
  "UNKNOWN",
  "NOT_STARTED",
  "EXPIRED",
  "USED_UP",
  "ALREADY_USED",
  "BELOW_MINIMUM",
  "NOTHING_TO_DISCOUNT",
  "EMPTY",
];

describe("quote problems", () => {
  it("has a message for every problem the API can name", () => {
    for (const problem of problems) {
      expect(az.cart.promoProblem[promoProblemKey(problem, true)]).toBeTruthy();
      expect(az.cart.promoProblem[promoProblemKey(problem, false)]).toBeTruthy();
      expect(az.cart.certificateProblem[certificateProblemKey(problem)]).toBeTruthy();
    }
  });

  it("tells a guest that an unknown code may be personal", () => {
    expect(promoProblemKey("UNKNOWN", false)).toBe("UNKNOWN_GUEST");
    expect(promoProblemKey("UNKNOWN", true)).toBe("UNKNOWN");
    expect(promoProblemKey("EXPIRED", false)).toBe("EXPIRED");
  });

  it("falls back for a problem that does not fit or is new", () => {
    expect(promoProblemKey("EMPTY", true)).toBe("OTHER");
    expect(certificateProblemKey("BELOW_MINIMUM")).toBe("OTHER");
    expect(certificateProblemKey("BLOCKED" as OfferProblem)).toBe("OTHER");
  });

  it("separates too many attempts and refused codes from a broken connection", () => {
    const offers = { ...noOffers, promoCode: "KAIZEN" };
    expect(quoteFailure(429, offers)).toBe("tooMany");
    expect(quoteFailure(400, offers)).toBe("offers");
    expect(quoteFailure(400, noOffers)).toBe("failed");
    expect(quoteFailure(0, offers)).toBe("failed");
  });
});

describe("chosen offers", () => {
  it("reads only usable values from storage", () => {
    expect(parseOffers(null)).toEqual(noOffers);
    expect(parseOffers("not json")).toEqual(noOffers);
    expect(parseOffers('{"promoCode":7,"bonuses":"-5","certificateCode":" ABCD-1234 "}')).toEqual({
      promoCode: "",
      bonuses: "",
      certificateCode: "ABCD-1234",
    });
  });

  it("sends only what was chosen", () => {
    expect(offersBody({ ...noOffers, bonuses: "5.50" })).toEqual({ bonuses: "5.50" });
    expect(hasOffers(noOffers)).toBe(false);
    expect(hasOffers({ ...noOffers, certificateCode: "A" })).toBe(true);
  });

  it("accepts bonus amounts of whole qepiks above zero", () => {
    expect(readBonusAmount(" 5,5 ")).toBe("5.5");
    expect(readBonusAmount("0.01")).toBe("0.01");
    for (const value of ["", "0", "0.00", "-1", "1.005", "1e3", "abc"])
      expect(readBonusAmount(value)).toBeNull();
  });
});

describe("bonusNote", () => {
  const programme = { active: true, maxSpendPercent: "30.00", minSpendTotal: "20.00" };
  const bonuses = { balance: "10.00", available: "6.00", used: "0.00" };

  it("explains why bonuses cannot be used", () => {
    expect(bonusNote({ ...bonuses, balance: "-3.50", available: "0.00" }, "", programme)).toBe("debt");
    expect(bonusNote({ ...bonuses, balance: "0.00", available: "0.00" }, "", programme)).toBe("none");
    expect(bonusNote({ ...bonuses, available: "0.00" }, "", programme)).toBe("belowMinimum");
    expect(bonusNote({ ...bonuses, available: "0.00" }, "", { ...programme, active: false })).toBe("closed");
    expect(bonusNote({ ...bonuses, available: "0.00" }, "", { ...programme, maxSpendPercent: "0.00" })).toBe(
      "closed",
    );
    expect(bonusNote({ ...bonuses, available: "0.00" }, "", null)).toBe("closed");
  });

  it("says when the server used less than was asked", () => {
    expect(bonusNote({ ...bonuses, used: "6.00" }, "9", programme)).toBe("capped");
    expect(bonusNote({ ...bonuses, used: "6.00" }, "6", programme)).toBeNull();
    expect(bonusNote(bonuses, "", programme)).toBeNull();
  });
});
