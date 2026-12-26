import { describe, expect, it } from "vitest";

import { addressValues, checkAddress, describeDevice, hasBonuses } from "./account";

const filled = {
  ...addressValues(null),
  recipientName: " Aysel ",
  phone: "050 111 22 33",
  city: "Bakı",
  line: "Nizami 1",
};

describe("hasBonuses", () => {
  it("shows the balance while the programme runs or while something is on it", () => {
    expect(hasBonuses({ active: true, balance: "0.00" })).toBe(true);
    expect(hasBonuses({ active: false, balance: "5.00" })).toBe(true);
    expect(hasBonuses({ active: false, balance: "-2.50" })).toBe(true);
    expect(hasBonuses({ active: false, balance: "0.00" })).toBe(false);
  });
});

describe("checkAddress", () => {
  it("trims the text, writes the phone in full and drops empty optional fields", () => {
    expect(checkAddress(filled)).toEqual({
      errors: {},
      body: {
        label: null,
        recipientName: "Aysel",
        phone: "+994501112233",
        city: "Bakı",
        line: "Nizami 1",
        note: null,
        isDefault: false,
      },
    });
  });

  it("names every field that has to be corrected", () => {
    expect(checkAddress(addressValues(null)).errors).toEqual({
      recipientName: "missing",
      phone: "missing",
      city: "missing",
      line: "missing",
    });
    expect(checkAddress({ ...filled, phone: "12" }).errors).toEqual({ phone: "phoneInvalid" });
  });
});

describe("describeDevice", () => {
  it("reads the browser and the system", () => {
    const chrome = "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
    expect(describeDevice(`Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${chrome}`)).toBe("Chrome, Windows");
    expect(describeDevice(`Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${chrome} Edg/143.0.0.0`)).toBe("Edge, Windows");
    expect(
      describeDevice(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1",
      ),
    ).toBe("Safari, iPhone");
  });

  it("says nothing about an unknown client", () => {
    expect(describeDevice(null)).toBeNull();
    expect(describeDevice("curl/8.0")).toBeNull();
  });
});
