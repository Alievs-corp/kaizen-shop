import { describe, expect, it } from "vitest";

import { crumbsFor, findNavItem } from "./navigation";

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

  it("names the account page of a seller", () => {
    expect(crumbsFor("/admin/sellers/42/account").at(-1)).toEqual({ label: "Hesablaşma" });
    expect(crumbsFor("/admin/sellers/42").at(-1)).toEqual({ label: "Redaktə" });
  });

  it("tells the seller area from the list of sellers", () => {
    expect(findNavItem("/admin/sellers/42")?.item.href).toBe("/admin/sellers");
    expect(findNavItem("/admin/seller/products/42")?.item.href).toBe("/admin/seller/products");
    expect(crumbsFor("/admin/seller/orders").at(-1)).toEqual({ label: "Sifarişlər", href: "/admin/seller/orders" });
  });
});
