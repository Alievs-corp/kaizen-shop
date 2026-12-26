import { describe, expect, it } from "vitest";

import {
  activityHref,
  canCancelRegistration,
  checkAnswer,
  currentGiveaways,
  currentQuests,
  eventStage,
  maxAnswer,
  readActivityFilters,
} from "./activity";

const event = { startsAt: "2027-01-10T15:00:00Z", endsAt: "2027-01-10T18:00:00Z" } as const;
const at = (value: string) => Date.parse(value);
const before = at("2027-01-09T12:00:00Z");

describe("event stage", () => {
  it("follows the registration state before the start", () => {
    expect(eventStage({ ...event, registration: "OPEN" }, before)).toBe("open");
    expect(eventStage({ ...event, registration: "FULL" }, before)).toBe("full");
    expect(eventStage({ ...event, registration: "CLOSED" }, before)).toBe("closed");
  });

  it("changes exactly at the start and at the end", () => {
    expect(eventStage({ ...event, registration: "CLOSED" }, at(event.startsAt) - 1)).toBe("closed");
    expect(eventStage({ ...event, registration: "CLOSED" }, at(event.startsAt))).toBe("started");
    expect(eventStage({ ...event, registration: "CLOSED" }, at(event.endsAt))).toBe("past");
  });

  it("puts a cancellation above everything else", () => {
    for (const now of [before, at(event.startsAt), at(event.endsAt)]) {
      expect(eventStage({ ...event, registration: "CANCELLED" }, now)).toBe("cancelled");
    }
  });

  it("offers cancelling only before the start of an event that takes place", () => {
    expect((["open", "full", "closed"] as const).every(canCancelRegistration)).toBe(true);
    expect((["started", "past", "cancelled"] as const).some(canCancelRegistration)).toBe(false);
  });
});

describe("giveaways", () => {
  it("leaves finished ones out of the current list", () => {
    const list = [{ phase: "OPEN" }, { phase: "DRAWN" }, { phase: "CLOSED" }, { phase: "UPCOMING" }] as const;
    expect(currentGiveaways(list).map(({ phase }) => phase)).toEqual(["OPEN", "CLOSED", "UPCOMING"]);
  });

  it("requires an answer of a length the store accepts", () => {
    expect(checkAnswer("  \n ")).toBe("answerMissing");
    expect(checkAnswer(" Totoro ")).toBeNull();
    expect(checkAnswer("a".repeat(maxAnswer))).toBeNull();
    expect(checkAnswer("a".repeat(maxAnswer + 1))).toBe("answerLong");
  });
});

describe("quests", () => {
  it("keeps full ones and leaves closed ones out of the current list", () => {
    const list = [{ phase: "OPEN" }, { phase: "CLOSED" }, { phase: "FULL" }, { phase: "UPCOMING" }] as const;
    expect(currentQuests(list).map(({ phase }) => phase)).toEqual(["OPEN", "FULL", "UPCOMING"]);
  });
});

describe("activity addresses", () => {
  it("reads only sensible pages", () => {
    expect(readActivityFilters({ past: "true", page: "2" })).toEqual({ past: true, page: 2 });
    for (const page of ["-1", "1.5", "abc", undefined, ["1", "2"]]) {
      expect(readActivityFilters({ page })).toEqual({ past: false, page: 0 });
    }
  });

  it("writes the shortest address", () => {
    expect(activityHref("/activity/events", { past: false, page: 0 })).toBe("/activity/events");
    expect(activityHref("/activity/events", { past: true, page: 1 })).toBe("/activity/events?past=true&page=1");
  });
});
