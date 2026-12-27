import { describe, expect, it } from "vitest";

import { deliveryZonePayload, deliveryZoneSchema, deliveryZoneValues } from "./delivery-zones";
import { bakuDayStart, orderParams, refundFormSchema, refundOutcome, refundPayload, refundValues, type OrderPayments } from "./orders";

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
  const schema = refundFormSchema({ goods: "40.00", delivery: "5.00", items: [] });

  it("keeps the refund within what is left", () => {
    expect(schema.safeParse({ goods: "40", items: [], delivery: "0", reason: "Qüsurlu" }).success).toBe(true);
    expect(schema.safeParse({ goods: "40.01", items: [], delivery: "0", reason: "Qüsurlu" }).success).toBe(false);
    expect(schema.safeParse({ goods: "0", items: [], delivery: "0.00", reason: "Qüsurlu" }).success).toBe(false);
    expect(schema.safeParse({ goods: "abc", items: [], delivery: "0", reason: "Qüsurlu" }).success).toBe(false);
    expect(schema.safeParse({ goods: "1", items: [], delivery: "0", reason: " " }).success).toBe(false);
  });
});

describe("refund by item", () => {
  const item = (lineId: string, left: string) => ({ lineId, name: lineId, variantName: null, left });
  const refundable = { open: true, goods: "40.10", delivery: "0.00", until: null, items: [item("a", "30.00"), item("b", "10.10")] };
  const schema = refundFormSchema(refundable);
  const values = (first: string, second: string) => ({
    ...refundValues(refundable),
    reason: "Qüsurlu",
    items: [
      { lineId: "a", amount: first },
      { lineId: "b", amount: second },
    ],
  });

  it("starts with nothing chosen and asks for an amount", () => {
    expect(schema.safeParse(values("", "")).error?.issues[0]?.path).toEqual(["items", 0, "amount"]);
    expect(schema.safeParse(values("", "10.11")).error?.issues[0]?.path).toEqual(["items", 1, "amount"]);
    expect(schema.safeParse(values("", "10,1")).success).toBe(true);
  });

  it("sends the chosen items and their exact sum", () => {
    expect(refundPayload(values("0", "10,1"), "r")).toMatchObject({ goods: "10.10", items: [{ lineId: "b", amount: "10.1" }] });
    expect(refundPayload(values("0.05", "0.1"), "r").goods).toBe("0.15");
  });

  it("keeps one amount when there is nothing to choose", () => {
    const single = refundValues({ ...refundable, items: [item("a", "40.10")] });
    expect(single.items).toEqual([]);
    expect(refundPayload({ ...single, reason: "x" }, "r")).toMatchObject({ goods: "40.10", items: [] });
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
