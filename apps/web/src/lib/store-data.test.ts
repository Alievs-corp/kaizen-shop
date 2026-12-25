import { describe, expect, it } from "vitest";

import type { ActivityEventDetail, Branch, StoreSettings } from "@/lib/api/types";

import { branchesJsonLd, branchAddress, directionsUrl, eventJsonLd, siteJsonLd } from "./store-data";

const settings: StoreSettings = {
  phone: "",
  email: "",
  address: "",
  instagramUrl: "https://www.instagram.com/kaizen",
  tiktokUrl: "",
  youtubeUrl: "",
  telegramUrl: "",
  whatsappUrl: "",
};

const branch: Branch = {
  id: "b1",
  name: "Nizami",
  address: "",
  city: "Bakı",
  latitude: 40.3777,
  longitude: 49.892,
  phone: "",
  openingHours: "10:00-21:00",
};

describe("structured data", () => {
  it("leaves out contacts the store has not published", () => {
    const [organization] = siteJsonLd(settings, "az")["@graph"];
    expect(organization).toMatchObject({ sameAs: ["https://www.instagram.com/kaizen"] });
    for (const key of ["telephone", "email", "address"]) expect(organization).not.toHaveProperty(key);
  });

  it("describes a branch without inventing its street or opening days", () => {
    const store = branchesJsonLd([branch], settings, "en")["@graph"][1];
    expect(store).toMatchObject({
      "@type": "Store",
      url: "http://localhost:3000/en/branches",
      address: { addressLocality: "Bakı", addressCountry: "AZ" },
      geo: { latitude: 40.3777, longitude: 49.892 },
    });
    expect(store).not.toHaveProperty("openingHours");
    expect(store).not.toHaveProperty("telephone");
  });
});

const detail: ActivityEventDetail = {
  event: {
    id: "e1",
    slug: "kino-gecesi",
    kind: "SCREENING",
    title: "Kino gecəsi",
    summary: "",
    place: "Nizami filialı",
    accent: "sakura",
    imageUrl: null,
    startsAt: "2027-01-10T15:00:00Z",
    endsAt: "2027-01-10T18:00:00Z",
    registrationClosesAt: "2027-01-10T12:00:00Z",
    capacity: null,
    remaining: null,
    registration: "OPEN",
  },
  description: "",
};

describe("event data", () => {
  it("says only what the store has published", () => {
    const data = eventJsonLd(detail, "ru");
    expect(data).toMatchObject({
      "@type": "Event",
      name: "Kino gecəsi",
      url: "http://localhost:3000/ru/activity/events/kino-gecesi",
      startDate: "2027-01-10T15:00:00Z",
      eventStatus: "https://schema.org/EventScheduled",
      location: { "@type": "Place", name: "Nizami filialı" },
    });
    for (const key of ["description", "image", "offers", "maximumAttendeeCapacity", "remainingAttendeeCapacity"]) {
      expect(data).not.toHaveProperty(key);
    }
  });

  it("tells about a cancellation and the places left", () => {
    const event = { ...detail.event, registration: "CANCELLED", capacity: 20, remaining: 0 } as const;
    expect(eventJsonLd({ event, description: "Totoro" }, "az")).toMatchObject({
      description: "Totoro",
      eventStatus: "https://schema.org/EventCancelled",
      maximumAttendeeCapacity: 20,
      remainingAttendeeCapacity: 0,
    });
  });
});

describe("branch links", () => {
  it("points directions at the coordinates", () => {
    expect(directionsUrl(branch)).toBe("https://www.google.com/maps/dir/?api=1&destination=40.3777,49.892");
  });

  it("joins only the known parts of the address", () => {
    expect(branchAddress(branch)).toBe("Bakı");
    expect(branchAddress({ address: "Nizami 1", city: "Bakı" })).toBe("Nizami 1, Bakı");
  });
});
