import { describe, expect, it } from "vitest";

import { checkCredentials, normalizeEmail } from "@/lib/credentials";

describe("normalizeEmail", () => {
  it("trims and lowercases", () => {
    expect(normalizeEmail(" Aysel@Example.com ")).toBe("aysel@example.com");
  });

  it.each(["", "aysel", "aysel@example", "ay sel@example.com", "a@b..com", `${"a".repeat(250)}@b.az`])(
    "rejects %j",
    (value) => {
      expect(normalizeEmail(value)).toBeNull();
    },
  );
});

describe("checkCredentials", () => {
  it("names the first thing to correct", () => {
    expect(checkCredentials("register", "aysel", "short")).toBe("emailInvalid");
    expect(checkCredentials("register", "a@b.az", "short12")).toBe("passwordInvalid");
    expect(checkCredentials("register", "a@b.az", "ə".repeat(37))).toBe("passwordInvalid");
    expect(checkCredentials("register", "a@b.az", "moon-blade-7")).toBeNull();
  });

  it("asks only for some password when signing in", () => {
    expect(checkCredentials("login", "a@b.az", "")).toBe("passwordMissing");
    expect(checkCredentials("login", "a@b.az", "short")).toBeNull();
  });
});
