import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { fontVariables } from "@/app/fonts";
import { EyecatchProvider } from "@/components/motion/eyecatch";
import { BottomTabs } from "@/components/store/bottom-tabs";
import { FavouritesSync } from "@/components/store/favourites-sync";
import { Footer } from "@/components/store/footer";
import { Header } from "@/components/store/header";
import { ThemeSync } from "@/components/theme/theme-sync";
import { routing } from "@/i18n/routing";
import { siteUrl } from "@/lib/env";
import { themeScript } from "@/lib/theme";

import "@/styles/store.css";

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    metadataBase: new URL(siteUrl),
    title: { default: t("title"), template: "%s | Kaizen Shop" },
    description: t("description"),
  };
}

export const viewport: Viewport = { viewportFit: "cover" };

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("nav");

  return (
    <html lang={locale} className={fontVariables} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <NextIntlClientProvider>
          <EyecatchProvider>
            <a
              href="#main"
              className="btn btn-sun sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-90"
            >
              {t("skip")}
            </a>
            <Header />
            <main id="main" className="min-h-[60vh]">
              {children}
            </main>
            <Footer />
            <BottomTabs />
            <FavouritesSync />
            <ThemeSync />
          </EyecatchProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
