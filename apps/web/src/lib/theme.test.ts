import { afterEach, describe, expect, it, vi } from "vitest";

import { resolveTheme, themeKey, themeScript } from "./theme";

function runScript(stored: string | null | Error, prefersDark: boolean) {
  const dataset: Record<string, string> = {};
  vi.stubGlobal("document", { documentElement: { dataset } });
  vi.stubGlobal("matchMedia", () => ({ matches: prefersDark }));
  vi.stubGlobal("localStorage", {
    getItem(key: string) {
      if (stored instanceof Error) throw stored;
      return key === themeKey ? stored : null;
    },
  });
  new Function(themeScript)();
  return dataset.theme;
}

afterEach(() => vi.unstubAllGlobals());

describe("theme", () => {
  const cases = [
    [null, false, "light"],
    [null, true, "dark"],
    ["light", true, "light"],
    ["dark", false, "dark"],
    ["sepia", true, "dark"],
    ["", false, "light"],
  ] as const;

  it.each(cases)("turns a stored %s with a dark system %s into %s", (stored, prefersDark, theme) => {
    expect(resolveTheme(stored, prefersDark)).toBe(theme);
    expect(runScript(stored, prefersDark)).toBe(theme);
  });

  it("follows the system when storage is blocked", () => {
    expect(runScript(new Error("blocked"), true)).toBe("dark");
  });
});
