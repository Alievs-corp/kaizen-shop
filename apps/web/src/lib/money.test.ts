import { describe, expect, it } from "vitest";

import { formatPrice } from "./money";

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
