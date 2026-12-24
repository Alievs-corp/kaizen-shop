import { describe, expect, it } from "vitest";

import { isStaffRole, loginUrl, normalizePhone, safeNextPath } from "./auth";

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

describe("normalizePhone", () => {
  it.each([
    "+994 50 123 45 67",
    "994501234567",
    "050 123-45-67",
    "(50) 123 45 67",
  ])("normalises %s", (value) => {
    expect(normalizePhone(value)).toBe("+994501234567");
  });

  it.each(["", "12345", "05012345678", "+12", "abc501234567"])("rejects %j", (value) => {
    expect(normalizePhone(value)).toBeNull();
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
