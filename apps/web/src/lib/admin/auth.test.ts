import { describe, expect, it } from "vitest";

import { isStaffRole, loginUrl, safeNextPath } from "./auth";

describe("safeNextPath", () => {
  it.each(["/admin", "/admin/categories", "/admin/products?x=1"])("keeps %s", (value) => {
    expect(safeNextPath(value)).toBe(value);
  });

  it.each([
    null,
    "",
    "/",
    "/az/cart",
    "//evil.example/admin",
    "https://evil.example/admin",
    "/administrator",
    "/admin/../account",
    "/admin/%2e%2e/account",
    "/admin\\..\\account",
    "/admin/login?next=/admin",
  ])("falls back to the dashboard for %j", (value) => {
    expect(safeNextPath(value)).toBe("/admin");
  });
});

describe("loginUrl", () => {
  it("remembers an admin page", () => {
    expect(loginUrl("/admin/categories")).toBe("/admin/login?next=%2Fadmin%2Fcategories");
    expect(loginUrl("/admin")).toBe("/admin/login");
  });
});

describe("isStaffRole", () => {
  it("lets only staff and administrators in", () => {
    expect(isStaffRole("STAFF")).toBe(true);
    expect(isStaffRole("ADMIN")).toBe(true);
    expect(isStaffRole("SELLER")).toBe(false);
    expect(isStaffRole("CUSTOMER")).toBe(false);
  });
});
