import { describe, expect, it } from "vitest";

import type { AdminQuest } from "./activity-types";
import { questFormSchema, questPayload, questStatus, questValues, submissionParams } from "./quests";

const now = Date.parse("2026-12-25T12:00:00Z");

const quest: AdminQuest = {
  id: "1",
  slug: "cosplay",
  title: { az: "Kospley", ru: null, en: null },
  description: { az: "", ru: null, en: null },
  accent: "cobalt",
  imageUrl: null,
  reward: "5.50",
  opensAt: "2026-12-24T00:00:00Z",
  closesAt: "2026-12-30T00:00:00Z",
  maxWinners: 2,
  approvedCount: 1,
  pendingCount: 0,
  revision: 3,
  active: true,
  updatedAt: "2026-12-20T00:00:00Z",
};

describe("quest form", () => {
  const values = questValues(quest);

  it("keeps a saved quest and sends the reward as text", () => {
    expect(questFormSchema.safeParse(values).success).toBe(true);
    expect(questPayload(values)).toMatchObject({ reward: "5.50", maxWinners: 2, opensAt: "2026-12-24T00:00:00.000Z" });
    expect(questPayload({ ...values, reward: "7,5", maxWinners: "" })).toMatchObject({ reward: "7.5", maxWinners: null });
  });

  it("refuses rewards the server would refuse", () => {
    for (const reward of ["", "0", "0.00", "-1", "1.005", "10000", "abc"]) {
      expect(questFormSchema.safeParse({ ...values, reward }).success).toBe(false);
    }
    for (const reward of ["0.01", "10", "9999.99"]) {
      expect(questFormSchema.safeParse({ ...values, reward }).success).toBe(true);
    }
    expect(questFormSchema.safeParse({ ...values, closesAt: values.opensAt }).success).toBe(false);
  });
});

describe("quest status", () => {
  it("follows the dates, the limit and the visibility", () => {
    expect(questStatus(quest, now).id).toBe("open");
    expect(questStatus({ ...quest, approvedCount: 2 }, now).id).toBe("full");
    expect(questStatus({ ...quest, maxWinners: null, approvedCount: 500 }, now).id).toBe("open");
    expect(questStatus(quest, Date.parse(quest.closesAt)).id).toBe("closed");
    expect(questStatus(quest, Date.parse("2026-12-23T00:00:00Z")).id).toBe("upcoming");
    expect(questStatus({ ...quest, active: false }, now).id).toBe("hidden");
  });
});

describe("submission query", () => {
  it("sends only chosen filters and known columns", () => {
    const args = { q: "", status: "" as const, sort: { id: "submittedAt", desc: true }, page: 0, size: 20 };
    expect(submissionParams(args)).toEqual({ page: 0, size: 20, sort: "submitted_desc" });
    expect(submissionParams({ ...args, q: "a", status: "PENDING", sort: { id: "toString", desc: false } })).toEqual({
      page: 0,
      size: 20,
      q: "a",
      status: "PENDING",
    });
  });
});
