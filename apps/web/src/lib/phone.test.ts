import { describe, expect, it } from "vitest";

import { normalizePhone } from "./phone";

describe("normalizePhone", () => {
  it.each([
    "+994 50 123 45 67",
    "994501234567",
    "050 123-45-67",
    "(50) 123 45 67",
  ])("normalises %s", (value) => {
    expect(normalizePhone(value)).toBe("+994501234567");
  });

  it.each(["", "12345", "05012345678", "+12", "abc501234567"])("rejects %j", (value) => {
    expect(normalizePhone(value)).toBeNull();
  });
});
