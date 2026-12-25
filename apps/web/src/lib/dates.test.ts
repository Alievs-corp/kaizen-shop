import { describe, expect, it } from "vitest";

import { formatDay } from "@/lib/dates";

describe("formatDay", () => {
  it("shows the calendar day in Baku", () => {
    expect(formatDay("2026-12-25T12:07:06Z")).toBe("25.12.2026");
    expect(formatDay("2026-12-31T21:30:00Z")).toBe("01.01.2027");
  });
});
