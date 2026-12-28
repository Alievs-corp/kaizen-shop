import { describe, expect, it } from "vitest";

import { certificateSalesPayload, certificateSalesSchema, certificateSalesValues, refundHint } from "./certificate-sales";

const amounts = (...values: string[]) => values.map((value) => ({ value }));

describe("certificate sale settings", () => {
  it("take different amounts from 1 AZN and no amounts at all", () => {
    const parse = (...values: string[]) =>
      certificateSalesSchema.safeParse({ amounts: amounts(...values), unlimited: false, validMonths: "12" }).success;
    expect(parse("20", "50,50")).toBe(true);
    expect(parse()).toBe(true);
    expect(parse("0.99")).toBe(false);
    expect(parse("")).toBe(false);
    expect(parse("50", "50.00")).toBe(false);
  });

  it("need a whole number of months unless certificates never expire", () => {
    const parse = (validMonths: string, unlimited = false) =>
      certificateSalesSchema.safeParse({ amounts: [], unlimited, validMonths }).success;
    expect(parse("60")).toBe(true);
    expect(parse("61")).toBe(false);
    expect(parse("0")).toBe(false);
    expect(parse("1.5")).toBe(false);
    expect(parse("")).toBe(false);
    expect(parse("", true)).toBe(true);
    expect(parse("61", true)).toBe(true);
  });

  it("travel to the API as decimal strings", () => {
    const values = certificateSalesValues({ amounts: ["20.00"], validMonths: 12, ready: true });
    expect(values).toEqual({ amounts: amounts("20.00"), unlimited: false, validMonths: "12" });
    expect(certificateSalesPayload({ ...values, amounts: amounts("50,5") })).toEqual({
      amounts: ["50.5"],
      validMonths: 12,
    });
  });

  it("send no months when certificates never expire", () => {
    const values = certificateSalesValues({ amounts: [], validMonths: null, ready: true });
    expect(values).toEqual({ amounts: [], unlimited: true, validMonths: "" });
    expect(certificateSalesPayload({ ...values, validMonths: "6" })).toEqual({ amounts: [], validMonths: null });
  });
});

describe("a refund that is not possible", () => {
  const now = Date.parse("2026-06-01T00:00:00Z");
  const purchase = { status: "PAID", refundable: false, refundableUntil: "2026-06-20T00:00:00Z" } as const;
  const certificate = { active: true, amount: "50.00", balance: "50.00" };

  it("says why", () => {
    expect(refundHint({ ...purchase, refundable: true }, certificate, now)).toBeNull();
    expect(refundHint({ ...purchase, status: "REFUNDED" }, certificate, now)).toContain("qaytarılıb");
    expect(refundHint({ ...purchase, status: "REFUNDING" }, certificate, now)).toContain("təsdiq");
    expect(refundHint({ ...purchase, refundableUntil: "2026-05-01T00:00:00Z" }, certificate, now)).toContain("bitib");
    expect(refundHint(purchase, { ...certificate, balance: "10.00" }, now)).toContain("işlədilib");
    expect(refundHint(purchase, { ...certificate, active: false }, now)).toContain("aktiv edin");
  });
});
