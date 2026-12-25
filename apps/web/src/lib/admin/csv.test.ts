import { describe, expect, it } from "vitest";

import { csvCell, toCsv } from "./csv";

describe("csvCell", () => {
  it("quotes values and doubles inner quotes", () => {
    expect(csvCell('Box "S"; large')).toBe('"Box ""S""; large"');
  });

  it.each(["=HYPERLINK(1)", "+994501234567", "-2+3", "@SUM(A1)", "\tcmd", "\rcmd", "\ncmd", " =1+1", "＝1+1"])(
    "neutralises the formula start in %j",
    (value) => {
      expect(csvCell(value)).toBe(`"'${value}"`);
    },
  );

  it("leaves numbers, inner symbols and decimal strings untouched", () => {
    expect(csvCell(-3)).toBe('"-3"');
    expect(csvCell("a=b")).toBe('"a=b"');
    expect(csvCell("49.90")).toBe('"49.90"');
  });

  it("writes an empty cell for missing values", () => {
    expect(csvCell(null)).toBe('""');
    expect(csvCell(undefined)).toBe('""');
  });
});

describe("toCsv", () => {
  it("starts with a byte order mark and joins rows with CRLF", () => {
    expect(toCsv([["Ad", "Sıra"], ["=1", 2]])).toBe(
      `${String.fromCharCode(0xfeff)}"Ad";"Sıra"\r\n"'=1";"2"`,
    );
  });
});
