import { describe, expect, it } from "vitest";

import { orderProgress, refreshInterval, shownDiscounts } from "@/lib/orders";

const at = "2026-12-27T10:00:00Z";

describe("orderProgress", () => {
  it("shows what is still ahead for the chosen method", () => {
    const history = [
      { status: "PENDING_PAYMENT" as const, at },
      { status: "PAID" as const, at },
    ];
    const steps = orderProgress({ status: "PAID", fulfilment: "PICKUP", history });
    expect(steps.map((step) => step.status)).toEqual(["PENDING_PAYMENT", "PAID", "PREPARING", "READY", "COMPLETED"]);
    expect(steps.map((step) => step.at !== null)).toEqual([true, true, false, false, false]);
    expect(orderProgress({ status: "PAID", fulfilment: "DELIVERY", history })[3]?.status).toBe("SHIPPED");
  });

  it("promises nothing after a cancellation", () => {
    const history = [
      { status: "PENDING_PAYMENT" as const, at },
      { status: "CANCELLED" as const, at },
    ];
    expect(orderProgress({ status: "CANCELLED", fulfilment: "PICKUP", history })).toHaveLength(2);
  });
});

describe("refreshInterval", () => {
  it("stops once the order is finished", () => {
    expect(refreshInterval("PENDING_PAYMENT")).toBeLessThan(refreshInterval("PREPARING"));
    expect(refreshInterval("COMPLETED")).toBe(0);
    expect(refreshInterval("REFUNDED")).toBe(0);
  });
});

describe("shownDiscounts", () => {
  it("leaves out what was not used", () => {
    expect(
      shownDiscounts({ campaignDiscount: "0.00", promoDiscount: "5.00", bonusesUsed: "0.00", certificateUsed: "0" }),
    ).toEqual([{ key: "promoDiscount", amount: "5.00" }]);
  });
});
