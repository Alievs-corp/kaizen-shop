import { describe, expect, it } from "vitest";

import { canOpen, navigationFor, permissions } from "./access";
import { navigation, sellerNavigation } from "./navigation";

const seller = { role: "SELLER" as const, permissions: [] };

const support = { role: "STAFF", permissions: ["SUPPORT"] } as const;
const staff = { role: support.role, permissions: [...support.permissions] };

function hrefs(groups: typeof navigation) {
  return groups.flatMap((group) => group.items.map((item) => item.href));
}

describe("canOpen", () => {
  it("follows the permission of the section, also on its detail pages", () => {
    expect(canOpen(staff, "/admin/support/42")).toBe(true);
    expect(canOpen(staff, "/admin/faq/new")).toBe(true);
    expect(canOpen(staff, "/admin/products/42")).toBe(false);
    expect(canOpen(staff, "/admin")).toBe(true);
    expect(canOpen(staff, "/admin/settings")).toBe(true);
  });

  it("keeps staff accounts for administrators", () => {
    expect(canOpen({ role: "STAFF", permissions }, "/admin/staff")).toBe(false);
    expect(canOpen({ role: "ADMIN", permissions: [] }, "/admin/staff")).toBe(true);
  });

  it("keeps seller accounts for administrators", () => {
    expect(canOpen({ role: "STAFF", permissions }, "/admin/sellers/new")).toBe(false);
    expect(canOpen({ role: "ADMIN", permissions: [] }, "/admin/sellers/42")).toBe(true);
  });

  it("closes every staff page to a seller, whatever the permissions say", () => {
    for (const href of [...hrefs(navigation), "/admin/products/42", "/admin/unknown"]) {
      expect(canOpen({ role: "SELLER", permissions }, href)).toBe(false);
    }
    expect(canOpen(seller, "/admin/seller/products/42")).toBe(true);
    expect(canOpen(seller, "/admin/seller/orders")).toBe(true);
  });

  it("closes the seller area to the team", () => {
    for (const path of ["/admin/seller", "/admin/seller/products", "/admin/seller/orders"]) {
      expect(canOpen({ role: "ADMIN", permissions }, path)).toBe(false);
      expect(canOpen({ role: "STAFF", permissions }, path)).toBe(false);
    }
  });
});

describe("navigationFor", () => {
  it("shows an administrator everything", () => {
    expect(hrefs(navigationFor({ role: "ADMIN", permissions: [] }))).toEqual(hrefs(navigation));
  });

  it("shows a seller only the seller area", () => {
    expect(navigationFor(seller)).toEqual(sellerNavigation);
    expect(hrefs(sellerNavigation)).toEqual(["/admin/seller/products", "/admin/seller/orders", "/admin/seller/account"]);
  });

  it("hides what the person cannot open and leaves no empty group", () => {
    const groups = navigationFor(staff);
    expect(hrefs(groups)).toContain("/admin/support");
    expect(hrefs(groups)).not.toContain("/admin/products");
    expect(groups.every((group) => group.items.length > 0)).toBe(true);
    expect(groups.map((group) => group.label)).not.toContain("Kataloq");
  });

  it("gives every permission a section", () => {
    const used = new Set(navigation.flatMap((group) => group.items.map((item) => item.access)));
    for (const permission of permissions) expect(used).toContain(permission);
  });
});
