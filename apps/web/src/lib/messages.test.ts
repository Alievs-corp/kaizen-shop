import { describe, expect, it } from "vitest";

import { mergeMessages, nextOlderPage } from "./messages";

const at = (id: string, minute: number) => ({ id, createdAt: `2026-01-01T10:0${minute}:00Z` });

describe("mergeMessages", () => {
  it("puts the oldest first and keeps one copy of an overlapping message", () => {
    const merged = mergeMessages([at("b", 2), at("c", 3)], [at("d", 4), at("c", 3), at("a", 1)]);
    expect(merged.map((message) => message.id)).toEqual(["a", "b", "c", "d"]);
  });
});

describe("nextOlderPage", () => {
  it("never skips a message when new ones have moved the pages", () => {
    expect(nextOlderPage(100, 100)).toBe(1);
    expect(nextOlderPage(103, 100)).toBe(1);
    expect(nextOlderPage(200, 100)).toBe(2);
  });
});
