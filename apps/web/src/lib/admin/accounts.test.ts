import { describe, expect, it } from "vitest";

import {
  accountParams,
  permissionSummary,
  staffConflict,
  staffCreate,
  staffFormSchema,
  staffUpdate,
  staffValues,
} from "./accounts";

const values = {
  ...staffValues(null),
  phone: "050 111 22 33",
  name: "Leyla",
  permissions: ["REVIEWS" as const],
};

describe("staff form", () => {
  it("sends the phone in full and never sends permissions for an administrator", () => {
    expect(staffCreate(values)).toEqual({
      phone: "+994501112233",
      name: "Leyla",
      role: "STAFF",
      permissions: ["REVIEWS"],
    });
    expect(staffUpdate({ ...values, role: "ADMIN" })).toEqual({
      name: "Leyla",
      role: "ADMIN",
      status: "ACTIVE",
      permissions: [],
    });
  });

  it("rejects a bad phone, an empty name and an unknown permission", () => {
    expect(staffFormSchema.safeParse(values).success).toBe(true);
    expect(staffFormSchema.safeParse({ ...values, phone: "12" }).success).toBe(false);
    expect(staffFormSchema.safeParse({ ...values, name: " " }).success).toBe(false);
    expect(staffFormSchema.safeParse({ ...values, permissions: ["EVERYTHING"] }).success).toBe(false);
  });

  it("explains the conflicts the server names", () => {
    const conflict = (message: string, status = 409) => ({ status, message, fields: {} });
    expect(staffConflict(conflict("This account is blocked"))).toContain("bloklanıb");
    expect(staffConflict(conflict("Something else"))).toBeNull();
    expect(staffConflict(conflict("This account is blocked", 400))).toBeNull();
  });
});

describe("account lists", () => {
  it("maps the filters to the query", () => {
    const sort = { id: "createdAt", desc: true };
    expect(accountParams({ q: "ley", status: "BLOCKED", role: "STAFF", sort, page: 1, size: 20 })).toEqual({
      page: 1,
      size: 20,
      q: "ley",
      role: "STAFF",
      status: "BLOCKED",
      sort: "created_desc",
    });
    expect(accountParams({ q: "", status: "", sort: { id: "toString", desc: false }, page: 0, size: 20 })).toEqual({
      page: 0,
      size: 20,
    });
  });

  it("sums the permissions up", () => {
    expect(permissionSummary({ role: "ADMIN", permissions: [] })).toBe("Bütün bölmələr");
    expect(permissionSummary({ role: "STAFF", permissions: [] })).toBe("Yalnız idarə paneli");
    expect(permissionSummary({ role: "STAFF", permissions: ["REVIEWS", "CATALOG"] })).toBe("Kataloq, Rəylər");
  });
});
