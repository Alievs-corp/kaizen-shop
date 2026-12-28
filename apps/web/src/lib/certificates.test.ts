import { describe, expect, it } from "vitest";

import { certificateRefresh, certificateState } from "./certificates";

const now = Date.parse("2026-06-01T00:00:00Z");
const paid = { status: "PAID", active: true, balance: "50.00", expiresAt: "2027-06-01T00:00:00Z" } as const;

describe("a bought certificate", () => {
  it("is named by what its owner can do with it", () => {
    expect(certificateState(paid, now)).toBe("ready");
    expect(certificateState({ ...paid, balance: "0.00" }, now)).toBe("empty");
    expect(certificateState({ ...paid, expiresAt: "2026-06-01T00:00:00Z" }, now)).toBe("expired");
    expect(certificateState({ ...paid, expiresAt: null }, now)).toBe("ready");
    expect(certificateState({ ...paid, active: false }, now)).toBe("off");
    expect(certificateState({ ...paid, status: "REFUNDING", active: false }, now)).toBe("refunding");
    expect(certificateState({ ...paid, status: "REFUNDED", active: false, balance: "0.00" }, now)).toBe("refunded");
    expect(certificateState({ ...paid, status: "PENDING_PAYMENT", active: false, expiresAt: null }, now)).toBe("waiting");
  });

  it("is read again only while the payment is open", () => {
    expect(certificateRefresh({ status: "PENDING_PAYMENT" })).toBeGreaterThan(0);
    expect(certificateRefresh(paid)).toBe(0);
  });
});
