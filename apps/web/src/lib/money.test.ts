import { describe, expect, it } from "vitest";

import { comparePrices, formatPrice } from "./money";

describe("formatPrice", () => {
  it("drops zero cents", () => {
    expect(formatPrice("89.00")).toBe("89 ₼");
  });

  it("keeps non-zero cents", () => {
    expect(formatPrice("12.90")).toBe("12.90 ₼");
  });

  it("groups thousands without floating point", () => {
    expect(formatPrice("1234567.05")).toBe("1 234 567.05 ₼");
  });
});

describe("comparePrices", () => {
  it("orders by amount without floating point", () => {
    expect(comparePrices("9.90", "100.00")).toBe(-1);
    expect(comparePrices("25.5", "25.50")).toBe(0);
    expect(comparePrices("9999999999.02", "9999999999.01")).toBe(1);
  });
});
