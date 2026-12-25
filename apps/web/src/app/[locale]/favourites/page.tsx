import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { FavouritesView } from "@/components/store/favourites-view";

export async function generateMetadata({ params }: PageProps<"/[locale]/favourites">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "favourites" });
  return { title: t("title"), robots: { index: false } };
}

export default async function FavouritesPage({ params }: PageProps<"/[locale]/favourites">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("favourites");

  return (
    <div className="wrap py-8 lg:py-12">
      <h1 className="rise display mb-8 text-6xl sm:text-8xl">{t("title")}</h1>
      <FavouritesView />
    </div>
  );
}
