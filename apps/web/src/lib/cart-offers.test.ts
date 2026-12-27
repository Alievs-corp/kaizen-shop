import { describe, expect, it } from "vitest";

import type { OfferProblem } from "@/lib/api/types";
import {
  bonusNote,
  certificateProblemKey,
  hasOffers,
  lostSession,
  noOffers,
  offersBody,
  offersFor,
  parseOwnedOffers,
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
    const nothing = { owner: null, offers: noOffers };
    expect(parseOwnedOffers(null)).toEqual(nothing);
    expect(parseOwnedOffers("not json")).toEqual(nothing);
    expect(parseOwnedOffers('{"promoCode":"OLD"}')).toEqual(nothing);
    expect(parseOwnedOffers('{"offers":{"promoCode":"NO-OWNER"}}')).toEqual(nothing);
    expect(
      parseOwnedOffers(
        '{"owner":"a","offers":{"promoCode":7,"bonuses":"-5","certificateCode":" ABCD-1234 "}}',
      ),
    ).toEqual({ owner: "a", offers: { promoCode: "", bonuses: "", certificateCode: "ABCD-1234" } });
  });

  it("belong to the same person or pass from a guest to a person", () => {
    const offers = { ...noOffers, promoCode: "KAIZEN" };
    expect(offersFor({ owner: "a", offers }, "a").offers).toEqual(offers);
    expect(offersFor({ owner: null, offers }, null).offers).toEqual(offers);
    expect(offersFor({ owner: null, offers }, "a")).toEqual({ owner: "a", offers });
    expect(offersFor({ owner: "a", offers }, "b")).toEqual({ owner: "b", offers: noOffers });
    expect(offersFor({ owner: "a", offers }, null)).toEqual({ owner: null, offers: noOffers });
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

describe("lostSession", () => {
  it("is a quote without bonuses for somebody who signed in", () => {
    const bonuses = { balance: "0.00", available: "0.00", used: "0.00" };
    expect(lostSession({ bonuses: null }, "a")).toBe(true);
    expect(lostSession({ bonuses: null }, null)).toBe(false);
    expect(lostSession({ bonuses }, "a")).toBe(false);
  });
});

describe("bonusNote", () => {
  const programme = { active: true, maxSpendPercent: "30.00", minSpendTotal: "20.00" };
  const quote = (bonuses: { balance?: string; available?: string; used?: string }, total = "15.00") => ({
    total,
    bonuses: { balance: "10.00", available: "0.00", used: "0.00", ...bonuses },
    certificate: null,
  });

  it("explains why bonuses cannot be used", () => {
    expect(bonusNote(quote({ balance: "-3.50" }), "", programme)).toBe("debt");
    expect(bonusNote(quote({ balance: "0.00" }), "", programme)).toBe("none");
    expect(bonusNote(quote({}), "", programme)).toBe("belowMinimum");
    expect(bonusNote(quote({}), "", { ...programme, active: false })).toBe("closed");
    expect(bonusNote(quote({}), "", { ...programme, maxSpendPercent: "0.00" })).toBe("closed");
  });

  it("says nothing before the programme is known or without bonuses", () => {
    expect(bonusNote(quote({}), "", null)).toBeNull();
    expect(bonusNote(quote({ balance: "0.00" }), "", undefined)).toBeNull();
    expect(bonusNote({ ...quote({}), bonuses: null }, "", programme)).toBeNull();
  });

  it("says nothing when a promo code leaves nothing to pay", () => {
    expect(bonusNote(quote({}, "0.00"), "", { ...programme, minSpendTotal: "0.00" })).toBeNull();
    expect(bonusNote(quote({}, "0.00"), "", programme)).toBeNull();
  });

  it("counts what a certificate pays towards the minimum", () => {
    const certificate = { ending: "1234", used: "15.00", balance: "0.00", problem: null };
    expect(bonusNote({ ...quote({}, "4.99"), certificate }, "", programme)).toBe("belowMinimum");
    expect(bonusNote({ ...quote({}, "5.00"), certificate }, "", programme)).toBeNull();
  });

  it("says when the server used less than was asked", () => {
    expect(bonusNote(quote({ available: "6.00", used: "6.00" }), "9", programme)).toBe("capped");
    expect(bonusNote(quote({ available: "6.00", used: "6.00" }), "6", programme)).toBeNull();
    expect(bonusNote(quote({ available: "6.00" }), "", programme)).toBeNull();
  });
});
