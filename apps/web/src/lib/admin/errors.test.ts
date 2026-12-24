import { describe, expect, it } from "vitest";

import { describeError, readEnvelope } from "./api/errors";
import { createSerialQueue } from "./serial-queue";

describe("readEnvelope", () => {
  it("unwraps the data of a successful answer", () => {
    expect(readEnvelope(200, { success: true, message: "OK", data: [1] })).toEqual({ data: [1] });
    expect(readEnvelope(200, { success: true, message: "OK" })).toEqual({ data: null });
    expect(readEnvelope(204, null)).toEqual({ data: null });
  });

  it("keeps the status and field messages of a failure", () => {
    expect(readEnvelope(400, { success: false, message: "Invalid", data: { slug: "taken", other: 1 } })).toEqual({
      error: { status: 400, message: "Invalid", fields: { slug: "taken" } },
    });
  });

  it("treats a dead connection and a non-envelope page as errors", () => {
    expect(readEnvelope(0, undefined)).toEqual({ error: { status: 0, message: "", fields: {} } });
    expect(readEnvelope(200, "<html>")).toEqual({ error: { status: 200, message: "", fields: {} } });
  });
});

describe("describeError", () => {
  it("speaks Azerbaijani for known statuses and unknown values", () => {
    expect(describeError({ status: 403, message: "Forbidden", fields: {} })).toBe(
      "Bu əməliyyat üçün icazəniz yoxdur.",
    );
    expect(describeError(new Error("boom"))).toContain("Gözlənilməz");
  });
});

describe("createSerialQueue", () => {
  it("starts a task only after the previous one has finished, even when it failed", async () => {
    const runInTurn = createSerialQueue();
    const events: string[] = [];
    const slow = runInTurn(async () => {
      events.push("first start");
      await new Promise((resolve) => setTimeout(resolve, 10));
      events.push("first end");
      throw new Error("boom");
    });
    const next = runInTurn(() => {
      events.push("second start");
      return 2;
    });
    await expect(slow).rejects.toThrow("boom");
    await expect(next).resolves.toBe(2);
    expect(events).toEqual(["first start", "first end", "second start"]);
  });
});
