import { describe, expect, it } from "vitest";

import { visitorHeaders } from "./visitor";

describe("visitor headers", () => {
  it("passes on who is asking and nothing else", () => {
    const request = new Request("http://localhost/api/session/otp", {
      headers: {
        "Accept-Language": "ru",
        "User-Agent": "Phone",
        "X-Forwarded-For": "203.0.113.7",
        Authorization: "Bearer secret",
        Cookie: "kz_access=secret",
      },
    });
    expect(visitorHeaders(request)).toEqual({
      "accept-language": "ru",
      "user-agent": "Phone",
      "x-forwarded-for": "203.0.113.7",
    });
  });

  it("leaves out what the visitor did not send", () => {
    expect(visitorHeaders(new Request("http://localhost/"))).toEqual({});
  });
});
