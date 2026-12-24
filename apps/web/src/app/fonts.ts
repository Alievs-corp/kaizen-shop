import localFont from "next/font/local";

export const manat = localFont({
  src: [
    { path: "./fonts/manat.woff2", weight: "100 900", style: "normal" },
    { path: "./fonts/manat-italic.woff2", weight: "100 900", style: "italic" },
  ],
  variable: "--font-manat",
  display: "block",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+20BC" }],
});

export const rounded = localFont({
  src: [
    { path: "./fonts/rounded-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/rounded-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/rounded-700.woff2", weight: "700", style: "normal" },
    { path: "./fonts/rounded-800.woff2", weight: "800", style: "normal" },
  ],
  variable: "--font-rounded",
  display: "swap",
});

export const alumni = localFont({
  src: [
    { path: "./fonts/alumni-800-italic.woff2", weight: "800", style: "italic" },
    { path: "./fonts/alumni-900-italic.woff2", weight: "900", style: "italic" },
  ],
  variable: "--font-alumni",
  display: "swap",
});

export const dela = localFont({
  src: "./fonts/dela-sfx.woff2",
  variable: "--font-dela",
  display: "swap",
  preload: false,
});

export const fontVariables = `${manat.variable} ${rounded.variable} ${alumni.variable} ${dela.variable}`;
