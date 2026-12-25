import { describe, expect, it } from "vitest";

import {
  eventFormSchema,
  eventPayload,
  eventStatus,
  eventValues,
  fieldOf,
  giveawayFormSchema,
  giveawayStatus,
  giveawayValues,
  newsStatus,
} from "./activity";
import type { AdminEvent } from "./activity-types";
import { fromBakuInput, isBakuInput, toBakuInput } from "./baku-time";

const now = Date.parse("2026-12-25T12:00:00Z");

const event: AdminEvent = {
  id: "1",
  slug: "meetup",
  kind: "MEETUP",
  title: { az: "Görüş", ru: null, en: null },
  summary: { az: "", ru: null, en: null },
  description: { az: "", ru: null, en: null },
  place: { az: "Bakı", ru: null, en: null },
  accent: "cobalt",
  imageUrl: null,
  startsAt: "2026-12-30T15:00:00Z",
  endsAt: "2026-12-30T18:00:00Z",
  registrationClosesAt: "2026-12-29T20:00:00Z",
  capacity: 2,
  registeredCount: 1,
  active: true,
  cancelled: false,
  updatedAt: "2026-12-20T00:00:00Z",
};

describe("Baku time", () => {
  it("shows and reads the clock of Baku wherever the browser is", () => {
    expect(toBakuInput("2026-12-29T20:30:00Z")).toBe("2026-12-30T00:30");
    expect(fromBakuInput("2026-12-30T00:30")).toBe("2026-12-29T20:30:00.000Z");
    expect(toBakuInput(null)).toBe("");
  });

  it("refuses incomplete and impossible dates", () => {
    expect(isBakuInput("2026-12-30T00:30")).toBe(true);
    expect(isBakuInput("")).toBe(false);
    expect(isBakuInput("2026-13-01T10:00")).toBe(false);
  });
});

describe("event form", () => {
  const values = eventValues(event);

  it("keeps the dates and capacity of a saved event", () => {
    expect(eventFormSchema.safeParse(values).success).toBe(true);
    expect(eventPayload(values)).toMatchObject({ startsAt: "2026-12-30T15:00:00.000Z", capacity: 2, imageUrl: null });
    expect(eventPayload({ ...values, capacity: "" }).capacity).toBeNull();
  });

  it("names the field that is wrong", () => {
    const failed = (change: Partial<typeof values>) =>
      eventFormSchema.safeParse({ ...values, ...change }).error?.issues.map((issue) => issue.path.join("."));
    expect(failed({ endsAt: values.startsAt })).toEqual(["endsAt"]);
    expect(failed({ registrationClosesAt: values.endsAt })).toEqual(["registrationClosesAt"]);
    expect(failed({ capacity: "0" })).toEqual(["capacity"]);
    expect(failed({ startsAt: "" })).toContain("startsAt");
  });

  it("recognises its own fields only", () => {
    const isField = fieldOf(values);
    expect(isField("title.az")).toBe(true);
    expect(isField("capacity")).toBe(true);
    expect(isField("title")).toBe(false);
    expect(isField("title.de")).toBe(false);
    expect(isField("toString")).toBe(false);
  });
});

describe("giveaway form", () => {
  it("needs an end after the start and at least one winner", () => {
    const values = {
      ...giveawayValues(null),
      title: { az: "Fiqur", ru: "", en: "" },
      prize: { az: "Fiqur", ru: "", en: "" },
      opensAt: "2026-12-30T10:00",
      closesAt: "2026-12-31T10:00",
    };
    expect(giveawayFormSchema.safeParse(values).success).toBe(true);
    expect(giveawayFormSchema.safeParse({ ...values, closesAt: values.opensAt }).success).toBe(false);
    expect(giveawayFormSchema.safeParse({ ...values, winnerCount: "0" }).success).toBe(false);
    expect(giveawayFormSchema.safeParse({ ...values, winnerCount: "101" }).success).toBe(false);
  });
});

describe("statuses", () => {
  it("describe an event", () => {
    expect(eventStatus(event, now).id).toBe("open");
    expect(eventStatus({ ...event, registeredCount: 2 }, now).id).toBe("full");
    expect(eventStatus({ ...event, capacity: null, registeredCount: 500 }, now).id).toBe("open");
    expect(eventStatus(event, Date.parse(event.registrationClosesAt)).id).toBe("closed");
    expect(eventStatus(event, Date.parse(event.endsAt) + 1).id).toBe("past");
    expect(eventStatus({ ...event, active: false }, now).id).toBe("hidden");
    expect(eventStatus({ ...event, cancelled: true }, now).id).toBe("cancelled");
  });

  it("describe a giveaway", () => {
    const giveaway = { active: true, opensAt: "2026-12-24T00:00:00Z", closesAt: "2026-12-26T00:00:00Z", drawnAt: null };
    expect(giveawayStatus(giveaway, now).id).toBe("open");
    expect(giveawayStatus(giveaway, Date.parse("2026-12-23T00:00:00Z")).id).toBe("upcoming");
    expect(giveawayStatus(giveaway, Date.parse(giveaway.closesAt)).id).toBe("closed");
    expect(giveawayStatus({ ...giveaway, active: false }, Date.parse(giveaway.closesAt)).id).toBe("closed");
    expect(giveawayStatus({ ...giveaway, drawnAt: "2026-12-26T01:00:00Z" }, now).id).toBe("drawn");
  });

  it("describe a news post", () => {
    expect(newsStatus({ active: true, publishedAt: "2026-12-25T11:00:00Z" }, now).id).toBe("published");
    expect(newsStatus({ active: true, publishedAt: "2026-12-25T13:00:00Z" }, now).id).toBe("scheduled");
    expect(newsStatus({ active: false, publishedAt: "2026-12-25T11:00:00Z" }, now).id).toBe("hidden");
  });
});
