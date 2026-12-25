import { describe, expect, it } from "vitest";

import { flightDelay, startOpening } from "@/lib/box-opening";

describe("box opening", () => {
  it("shows the contents at once when motion is reduced", () => {
    expect(startOpening(true)).toEqual({ phase: "open", animated: false });
  });

  it("builds suspense first otherwise", () => {
    expect(startOpening(false)).toEqual({ phase: "suspense", animated: true });
  });

  it("never keeps the last item waiting for longer than a second", () => {
    expect(flightDelay(0, 3)).toBe(0);
    expect(flightDelay(2, 3)).toBe(260);
    expect(flightDelay(19, 20)).toBeLessThan(1000);
  });
});
