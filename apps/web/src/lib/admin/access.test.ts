import { describe, expect, it } from "vitest";

import { canOpen, navigationFor, permissions } from "./access";
import { navigation } from "./navigation";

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
});

describe("navigationFor", () => {
  it("shows an administrator everything", () => {
    expect(hrefs(navigationFor({ role: "ADMIN", permissions: [] }))).toEqual(hrefs(navigation));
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
