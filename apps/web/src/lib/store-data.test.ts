import { describe, expect, it } from "vitest";

import type { Branch, StoreSettings } from "@/lib/api/types";

import { branchesJsonLd, branchAddress, directionsUrl, siteJsonLd } from "./store-data";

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

describe("branch links", () => {
  it("points directions at the coordinates", () => {
    expect(directionsUrl(branch)).toBe("https://www.google.com/maps/dir/?api=1&destination=40.3777,49.892");
  });

  it("joins only the known parts of the address", () => {
    expect(branchAddress(branch)).toBe("Bakı");
    expect(branchAddress({ address: "Nizami 1", city: "Bakı" })).toBe("Nizami 1, Bakı");
  });
});
