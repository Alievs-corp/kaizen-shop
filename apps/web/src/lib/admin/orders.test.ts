import { describe, expect, it } from "vitest";

import { deliveryZonePayload, deliveryZoneSchema, deliveryZoneValues } from "./delivery-zones";
import { bakuDayStart, orderParams, refundFormSchema, refundOutcome, type OrderPayments } from "./orders";

describe("orderParams", () => {
  it("turns chosen days into whole Baku days", () => {
    const params = orderParams({
      q: "",
      sort: { id: "createdAt", desc: true },
      page: 0,
      size: 20,
      status: "PAID",
      fulfilment: "",
      branchId: "",
      from: "2026-12-27",
      to: "2026-12-27",
    });
    expect(params).toMatchObject({
      status: "PAID",
      from: "2026-12-26T20:00:00.000Z",
      to: "2026-12-27T20:00:00.000Z",
    });
    expect(params).not.toHaveProperty("fulfilment");
    expect(bakuDayStart("27.12.2026")).toBeNull();
  });
});

describe("refundFormSchema", () => {
  const schema = refundFormSchema({ goods: "40.00", delivery: "5.00" });

  it("keeps the refund within what is left", () => {
    expect(schema.safeParse({ goods: "40", delivery: "0", reason: "Qüsurlu" }).success).toBe(true);
    expect(schema.safeParse({ goods: "40.01", delivery: "0", reason: "Qüsurlu" }).success).toBe(false);
    expect(schema.safeParse({ goods: "0", delivery: "0.00", reason: "Qüsurlu" }).success).toBe(false);
    expect(schema.safeParse({ goods: "abc", delivery: "0", reason: "Qüsurlu" }).success).toBe(false);
    expect(schema.safeParse({ goods: "1", delivery: "0", reason: " " }).success).toBe(false);
  });
});

describe("refundOutcome", () => {
  const payments = (status: string) =>
    ({ payments: [], refunds: [{ requestId: "r", status, problem: "Declined" }] }) as unknown as OrderPayments;

  it("claims success only when the provider confirmed it", () => {
    expect(refundOutcome(payments("DONE"), "r").ok).toBe(true);
    expect(refundOutcome(payments("SENDING"), "r").ok).toBe(false);
    expect(refundOutcome(payments("FAILED"), "r").text).toContain("Declined");
    expect(refundOutcome(payments("DONE"), "other").ok).toBe(false);
  });
});

describe("delivery zones", () => {
  it("send an empty limit as no limit", () => {
    const values = { ...deliveryZoneValues(null, 3), name: { az: "Bakı", ru: "", en: "" }, fee: "5" };
    expect(deliveryZonePayload(deliveryZoneSchema.parse(values))).toMatchObject({
      fee: "5",
      freeFrom: null,
      sortOrder: 3,
      active: true,
    });
    expect(deliveryZoneSchema.safeParse({ ...values, fee: "" }).success).toBe(false);
  });
});
