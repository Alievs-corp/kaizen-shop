import { afterEach, describe, expect, it, vi } from "vitest";

import { createSingleFlight } from "./single-flight";

afterEach(() => vi.useRealTimers());

describe("single flight", () => {
  it("shares one call between concurrent callers", async () => {
    const run = createSingleFlight<number>(1000);
    const start = vi.fn(async () => 1);
    const results = await Promise.all([run("a", start), run("a", start), run("a", start)]);
    expect(results).toEqual([1, 1, 1]);
    expect(start).toHaveBeenCalledTimes(1);
  });

  it("serves late callers until the hold time passes", async () => {
    vi.useFakeTimers();
    const run = createSingleFlight<number>(1000);
    const start = vi.fn(async () => 1);
    await run("a", start);
    await run("a", start);
    expect(start).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1001);
    await run("a", start);
    expect(start).toHaveBeenCalledTimes(2);
  });

  it("forgets a failed call at once", async () => {
    const run = createSingleFlight<number>(1000);
    await expect(run("a", () => Promise.reject(new Error("down")))).rejects.toThrow("down");
    await expect(run("a", async () => 2)).resolves.toBe(2);
  });

  it("keeps different keys apart", async () => {
    const run = createSingleFlight<string>(1000);
    await expect(run("a", async () => "a")).resolves.toBe("a");
    await expect(run("b", async () => "b")).resolves.toBe("b");
  });
});
