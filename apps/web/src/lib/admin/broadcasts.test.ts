import { describe, expect, it } from "vitest";

import { broadcastFormSchema, broadcastValues, smsParts } from "./broadcasts";

const values = broadcastValues(null);

describe("broadcast form", () => {
  it("asks for a title only inside the site", () => {
    const text = { az: "Salam", ru: "", en: "" };
    expect(broadcastFormSchema.safeParse({ ...values, channel: "SMS", text }).success).toBe(true);
    const result = broadcastFormSchema.safeParse({ ...values, channel: "IN_APP", text });
    expect(result.error?.issues[0]?.path).toEqual(["title", "az"]);
  });

  it("keeps an SMS short in every language", () => {
    const text = { az: "Salam", ru: "а".repeat(301), en: "" };
    const result = broadcastFormSchema.safeParse({ ...values, channel: "SMS", text });
    expect(result.error?.issues[0]?.path).toEqual(["text", "ru"]);
  });
});

describe("smsParts", () => {
  it("counts fewer characters per part once a letter needs Unicode", () => {
    expect(smsParts("")).toBe(0);
    expect(smsParts("a".repeat(160))).toBe(1);
    expect(smsParts("a".repeat(161))).toBe(2);
    expect(smsParts("ə".repeat(70))).toBe(1);
    expect(smsParts("ə".repeat(71))).toBe(2);
  });
});
