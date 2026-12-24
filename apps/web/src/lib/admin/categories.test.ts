import { describe, expect, it } from "vitest";

import {
  categoryCsv,
  categoryFormSchema,
  excludedParentIds,
  mapFieldErrors,
  saveErrorFields,
  toFormValues,
  toPayload,
} from "./categories";
import type { AdminCategory } from "./types";

function category(id: string, parentId: string | null): AdminCategory {
  return {
    id,
    parentId,
    slug: id,
    name: { az: `Ad ${id}`, ru: null, en: null },
    accent: "sun",
    imageUrl: null,
    sortOrder: 4,
    active: true,
    productCount: 2,
  };
}

describe("category form", () => {
  it("turns a category into form values and back into a payload", () => {
    expect(toPayload(toFormValues(category("a", null), 9))).toEqual({
      slug: "a",
      name: { az: "Ad a", ru: "", en: "" },
      parentId: null,
      accent: "sun",
      imageUrl: null,
      sortOrder: 4,
      active: true,
    });
  });

  it("starts a new category after the last one", () => {
    expect(toFormValues(null, 9).sortOrder).toBe("9");
  });

  it("requires the Azerbaijani name and a clean slug and address", () => {
    const values = { ...toFormValues(null, 1), slug: "Bad Slug", imageUrl: "javascript:alert(1)" };
    const result = categoryFormSchema.safeParse(values);
    const paths = result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
    expect(paths).toEqual(["name.az", "slug", "imageUrl"]);
  });

  it("accepts an empty slug, a relative image and a web image", () => {
    const values = { ...toFormValues(null, 1), name: { az: "Fiqurlar", ru: "", en: "" } };
    expect(categoryFormSchema.safeParse(values).success).toBe(true);
    for (const imageUrl of ["/images/a.webp", "https://cdn.example/a.webp"]) {
      expect(categoryFormSchema.safeParse({ ...values, imageUrl }).success).toBe(true);
    }
  });
});

describe("mapFieldErrors", () => {
  it("maps server keys to form fields and keeps the unknown ones", () => {
    expect(mapFieldErrors({ name: "required", slug: "taken", toString: "odd" })).toEqual({
      mapped: [
        ["name.az", "required"],
        ["slug", "taken"],
      ],
      unmapped: ["toString: odd"],
    });
  });
});

describe("saveErrorFields", () => {
  it("puts the server's slug conflict on the slug field", () => {
    const fields = saveErrorFields({ status: 409, message: "Slug already in use", fields: {} });
    expect(mapFieldErrors(fields).mapped).toEqual([["slug", "Bu slug artıq istifadə olunur"]]);
  });

  it("leaves other conflicts and validation errors as they are", () => {
    expect(saveErrorFields({ status: 409, message: "Conflicting update", fields: {} })).toEqual({});
    const fields = { "name.az": "must not be blank" };
    expect(saveErrorFields({ status: 400, message: "Validation failed", fields })).toBe(fields);
  });
});

describe("excludedParentIds", () => {
  it("excludes the category and all of its descendants", () => {
    const list = [category("c", "b"), category("a", null), category("b", "a"), category("d", null)];
    expect([...excludedParentIds(list, "a")].sort()).toEqual(["a", "b", "c"]);
  });
});

describe("categoryCsv", () => {
  it("names the parent category", () => {
    const list = [category("a", null), category("b", "a")];
    const rows = categoryCsv([category("b", "a")], list);
    expect(rows[1]?.[4]).toBe("Ad a");
  });
});
