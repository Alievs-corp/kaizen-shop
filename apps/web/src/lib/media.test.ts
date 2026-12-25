import { describe, expect, it } from "vitest";

import { imageVariant, isUploadedImage } from "./media";

const uploaded = "https://media.example/images/0b0c6a52-6a0b-4d0e-9d43-0f6a3a1d2c11/1280.webp";

describe("imageVariant", () => {
  it("picks the smallest variant that covers the width", () => {
    expect(imageVariant(uploaded, 64)).toMatch(/\/320\.webp$/);
    expect(imageVariant(uploaded, 321)).toMatch(/\/640\.webp$/);
    expect(imageVariant(uploaded, 3840)).toBe(uploaded);
  });

  it("leaves every other address alone", () => {
    for (const src of ["/demo/products/a.webp", "https://cdn.example/images/1280.webp"]) {
      expect(isUploadedImage(src)).toBe(false);
      expect(imageVariant(src, 64)).toBe(src);
    }
  });
});
