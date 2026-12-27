import { describe, expect, it } from "vitest";

import { findPendingModule, pendingModules } from "./modules";
import { crumbsFor, navigation } from "./navigation";

describe("crumbsFor", () => {
  it("builds the trail of a list and of its detail pages", () => {
    expect(crumbsFor("/admin")).toEqual([{ label: "İdarə paneli", href: "/admin" }]);
    expect(crumbsFor("/admin/categories/new")).toEqual([
      { label: "Kataloq" },
      { label: "Kateqoriyalar", href: "/admin/categories" },
      { label: "Yeni" },
    ]);
    expect(crumbsFor("/admin/categories/42").at(-1)).toEqual({ label: "Redaktə" });
  });
});

describe("pending modules", () => {
  it("are all reachable from the sidebar", () => {
    const hrefs = navigation.flatMap((group) => group.items.map((item) => item.href));
    for (const slug of Object.keys(pendingModules)) expect(hrefs).toContain(`/admin/${slug}`);
  });

  it("match only their own address", () => {
    expect(findPendingModule(["analytics"])?.title).toBe("Statistika");
    expect(findPendingModule(["analytics", "42"])).toBeNull();
    expect(findPendingModule(["toString"])).toBeNull();
    expect(findPendingModule([])).toBeNull();
  });
});
