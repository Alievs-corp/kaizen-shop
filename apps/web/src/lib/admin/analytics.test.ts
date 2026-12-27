import { describe, expect, it } from "vitest";

import { amountScale, highestSales, labelEvery, lastDays, periodProblem, pointLabel, shareOf } from "./analytics";

describe("lastDays", () => {
  it("counts today as the last day", () => {
    expect(lastDays(1, "2026-03-01")).toEqual({ from: "2026-03-01", to: "2026-03-01" });
    expect(lastDays(7, "2026-03-01")).toEqual({ from: "2026-02-23", to: "2026-03-01" });
  });
});

describe("periodProblem", () => {
  it("allows a full leap year and nothing longer", () => {
    expect(periodProblem({ from: "2028-01-01", to: "2028-12-31" })).toBeNull();
    expect(periodProblem({ from: "2027-12-31", to: "2028-12-31" })).toContain("366");
  });

  it("refuses an empty or reversed period", () => {
    expect(periodProblem({ from: "", to: "2026-03-01" })).not.toBeNull();
    expect(periodProblem({ from: "2026-03-02", to: "2026-03-01" })).not.toBeNull();
  });
});

describe("amountScale", () => {
  it("ends on a round number above the highest amount", () => {
    expect(amountScale(["68.00", "131.50"])).toEqual({ top: 150, ticks: [0, 50, 100, 150] });
    expect(amountScale(["0.00"]).top).toBe(1);
    expect(amountScale([]).ticks).toEqual([0, 1]);
  });
});

describe("chart helpers", () => {
  it("place amounts on the scale", () => {
    expect(shareOf("75.00", 150)).toBe(50);
    expect(shareOf("5.00", 0)).toBe(0);
    expect(highestSales([{ sales: "9.00" }, { sales: "10.50" }])).toBe(10.5);
    expect(highestSales([])).toBe(0);
  });

  it("name the days and months and thin the labels out", () => {
    expect(pointLabel("2026-03-05", "DAY")).toBe("5 mar");
    expect(pointLabel("2026-03-01", "MONTH")).toBe("mar 2026");
    expect(labelEvery(7)).toBe(1);
    expect(labelEvery(31)).toBe(4);
  });
});
