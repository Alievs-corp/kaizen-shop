import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ComingSoon } from "@/components/store/coming-soon";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[locale]/mystery-box">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "soon.mysteryBox" });
  return pageMetadata({ locale, path: "/mystery-box", title: t("title"), description: t("text") });
}

export default async function MysteryBoxPage({ params }: PageProps<"/[locale]/mystery-box">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ComingSoon page="mysteryBox" accent="sun" kana="ミステリー" />;
}
