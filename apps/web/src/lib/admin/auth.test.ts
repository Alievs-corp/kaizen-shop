import { describe, expect, it } from "vitest";

import { canEnterPanel, homeFor, isSellerPath, isStaffRole, landingPath, loginUrl, safeNextPath } from "./auth";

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

describe("canEnterPanel", () => {
  it("lets sellers in next to the team, but not customers", () => {
    expect((["ADMIN", "STAFF", "SELLER", "CUSTOMER"] as const).filter(canEnterPanel)).toEqual([
      "ADMIN",
      "STAFF",
      "SELLER",
    ]);
  });
});

describe("isSellerPath", () => {
  it("covers the seller area and nothing that looks like it", () => {
    for (const path of ["/admin/seller", "/admin/seller/products/42"]) expect(isSellerPath(path)).toBe(true);
    for (const path of ["/admin", "/admin/sellers", "/admin/sellers/42", "/seller"]) expect(isSellerPath(path)).toBe(false);
  });
});

describe("landingPath", () => {
  it("sends everybody to a page of their own area", () => {
    expect(landingPath("SELLER", "/admin")).toBe(homeFor("SELLER"));
    expect(landingPath("SELLER", "/admin/products?x=1")).toBe("/admin/seller/products");
    expect(landingPath("SELLER", "/admin/seller/orders?x=1")).toBe("/admin/seller/orders?x=1");
    expect(landingPath("STAFF", "/admin/seller/orders")).toBe("/admin");
    expect(landingPath("ADMIN", "/admin/seller?x=1")).toBe("/admin");
    expect(landingPath("ADMIN", "/admin/sellers")).toBe("/admin/sellers");
  });
});
