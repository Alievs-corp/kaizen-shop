import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";

import az from "./az.json";
import en from "./en.json";
import ru from "./ru.json";

function keysOf(value: unknown, path = ""): string[] {
  if (typeof value !== "object" || value === null) return [path];
  return Object.entries(value).flatMap(([key, inner]) => keysOf(inner, path ? `${path}.${key}` : key));
}

describe("storefront messages", () => {
  it("has the same keys in every language", () => {
    expect(keysOf(ru).toSorted()).toEqual(keysOf(az).toSorted());
    expect(keysOf(en).toSorted()).toEqual(keysOf(az).toSorted());
  });

  it("declines the places left in Russian", () => {
    const t = createTranslator({ locale: "ru", messages: ru, namespace: "activity" });
    expect([1, 3, 5, 11, 21].map((count) => t("placesLeft", { count }))).toEqual([
      "Осталось 1 место",
      "Осталось 3 места",
      "Осталось 5 мест",
      "Осталось 11 мест",
      "Осталось 21 место",
    ]);
  });
});
