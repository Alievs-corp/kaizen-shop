import { describe, expect, it } from "vitest";

import { checkRequest, linkHost, normalizeLink, readRequestFilters, requestsHref } from "./wishlist";

describe("request filters", () => {
  it("read only known values from the address", () => {
    expect(readRequestFilters({})).toEqual({ q: "", sort: "votes_desc", page: 0 });
    expect(readRequestFilters({ q: [" neko ", "x"], sort: "created_desc", page: "2" })).toEqual({
      q: "neko",
      sort: "created_desc",
      page: 2,
    });
    expect(readRequestFilters({ sort: "name", page: "-1" })).toEqual({ q: "", sort: "votes_desc", page: 0 });
  });

  it("return to the first page when another filter changes", () => {
    const filters = readRequestFilters({ q: "neko", page: "3" });
    expect(requestsHref(filters, { sort: "created_desc" })).toBe("/wishlist?q=neko&sort=created_desc");
    expect(requestsHref(filters, { page: 4 })).toBe("/wishlist?q=neko&page=4");
    expect(requestsHref(filters, { q: "" })).toBe("/wishlist");
  });
});

describe("normalizeLink", () => {
  it("accepts an address with or without the scheme", () => {
    expect(normalizeLink(" shop.test/a?b=1 ")).toBe("https://shop.test/a?b=1");
    expect(normalizeLink("http://shop.test/a")).toBe("http://shop.test/a");
    expect(normalizeLink("https://shop.test/ləl")).toBe("https://shop.test/l%C9%99l");
  });

  it.each(["javascript:alert(1)", "mailto:a@shop.test", "https://a:b@shop.test", "shop", "two words.test", "ftp://shop.test"])(
    "rejects %s",
    (value) => {
      expect(normalizeLink(value)).toBeNull();
    },
  );

  it("shows only the host", () => {
    expect(linkHost("https://www.shop.test/a")).toBe("shop.test");
  });
});

describe("checkRequest", () => {
  it("accepts a name alone", () => {
    expect(checkRequest(" Neko lampa ", " ")).toEqual({ errors: {}, body: { name: "Neko lampa", link: null } });
  });

  it("names every wrong field", () => {
    expect(checkRequest("!!!", "shop").errors).toEqual({ name: "nameMissing", link: "linkInvalid" });
    expect(checkRequest("a".repeat(161), "").errors).toEqual({ name: "nameLong" });
    expect(checkRequest("a", `shop.test/${"b".repeat(500)}`).errors).toEqual({ link: "linkInvalid" });
  });
});
