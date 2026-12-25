import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["az", "ru", "en"],
  defaultLocale: "az",
  localePrefix: "as-needed",
  localeDetection: false,
  alternateLinks: false,
});

export type Locale = (typeof routing.locales)[number];
