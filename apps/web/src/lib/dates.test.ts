import { expect, it } from "vitest";

import { bakuMomentOf, formatDay, isOneOuting } from "./dates";

it("writes the day in Baku the same way in every browser", () => {
  expect(formatDay("2026-01-02T10:00:00Z")).toBe("02.01.2026");
  expect(formatDay("2026-01-02T21:00:00Z")).toBe("03.01.2026");
});

it("reads the moment in Baku, past midnight included", () => {
  expect(bakuMomentOf("2026-12-31T15:05:00Z")).toEqual({ day: 31, month: 12, year: 2026, weekday: "Thu", time: "19:05" });
  expect(bakuMomentOf("2026-12-31T20:00:00Z")).toEqual({ day: 1, month: 1, year: 2027, weekday: "Fri", time: "00:00" });
});

it("tells an evening past midnight from an event of several days", () => {
  expect(isOneOuting("2026-12-31T17:00:00Z", "2026-12-31T20:30:00Z")).toBe(true);
  expect(isOneOuting("2026-12-31T20:00:00Z", "2027-01-01T19:00:00Z")).toBe(true);
  expect(isOneOuting("2026-12-31T15:00:00Z", "2027-01-01T14:00:00Z")).toBe(false);
});
