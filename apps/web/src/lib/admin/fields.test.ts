import { describe, expect, it } from "vitest";

import { branchFormSchema, branchPayload, branchValues } from "./branches";
import { fieldPath, firstLocaleWithError, translateServerMessage } from "./fields";
import { showSaveError } from "./save-errors";
import { settingsFormSchema } from "./settings";
import { rejectImage } from "./uploads";

describe("server errors", () => {
  it("turns server keys into form paths", () => {
    expect(fieldPath("variants[2].name.az")).toBe("variants.2.name.az");
  });

  it("translates known messages and keeps the rest", () => {
    expect(translateServerMessage("Stock out of range for A-1")).toContain("SKU: A-1");
    expect(translateServerMessage("Seller not found")).toBe("Satıcı tapılmadı");
    expect(translateServerMessage("Up to 18.50 can be paid out")).toBe("Hazırda ən çox 18.50 ₼ ödəmək olar");
    expect(translateServerMessage("toString")).toBe("toString");
  });

  it("marks known fields and names the unknown ones", () => {
    const marked: string[] = [];
    const message = showSaveError<{ a: string }>(
      { status: 400, message: "Validation failed", fields: { a: "bad", b: "odd" } },
      (path) => void marked.push(path),
      (path) => path === "a",
    );
    expect(marked).toEqual(["a"]);
    expect(message).toContain("b: odd");
  });
});

describe("firstLocaleWithError", () => {
  it("finds the language of a nested error", () => {
    expect(firstLocaleWithError({ variants: [undefined, { name: { en: { message: "x" } } }] })).toBe("en");
    expect(firstLocaleWithError({ slug: { message: "x", ref: { az: 1 } } })).toBeNull();
  });
});

describe("branch form", () => {
  it("accepts a decimal comma and rejects places off the map", () => {
    const values = { ...branchValues(null, 1), name: "Nizami", city: "Bakı", latitude: "40,3777", longitude: "49.892" };
    expect(branchFormSchema.safeParse(values).success).toBe(true);
    expect(branchPayload(values)).toMatchObject({ latitude: "40.3777", longitude: "49.892", sortOrder: 1 });
    expect(branchFormSchema.safeParse({ ...values, latitude: "91" }).success).toBe(false);
  });
});

describe("settings form", () => {
  it("allows empty fields and only https links", () => {
    const empty = {
      phone: "",
      email: "",
      address: "",
      instagramUrl: "",
      tiktokUrl: "",
      youtubeUrl: "",
      telegramUrl: "",
      whatsappUrl: "",
    };
    expect(settingsFormSchema.safeParse(empty).success).toBe(true);
    expect(settingsFormSchema.safeParse({ ...empty, telegramUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(settingsFormSchema.safeParse({ ...empty, email: "nope" }).success).toBe(false);
  });
});

describe("rejectImage", () => {
  it("rejects wrong types and oversized files before the upload", () => {
    expect(rejectImage({ name: "a.png", type: "image/png", size: 10 })).toBeNull();
    expect(rejectImage({ name: "a.gif", type: "image/gif", size: 10 })).toContain("a.gif");
    expect(rejectImage({ name: "a.png", type: "image/png", size: 8 * 1024 * 1024 + 1 })).toContain("8 MB");
  });
});
