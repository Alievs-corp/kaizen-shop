import { expect, it } from "vitest";

import { formatDay } from "./dates";

it("writes the day in Baku the same way in every browser", () => {
  expect(formatDay("2026-01-02T10:00:00Z")).toBe("02.01.2026");
  expect(formatDay("2026-01-02T21:00:00Z")).toBe("03.01.2026");
});
