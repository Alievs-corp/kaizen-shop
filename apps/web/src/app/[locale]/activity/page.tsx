import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ComingSoon } from "@/components/store/coming-soon";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[locale]/activity">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "soon.activity" });
  return pageMetadata({ locale, path: "/activity", title: t("title"), description: t("text") });
}

export default async function ActivityPage({ params }: PageProps<"/[locale]/activity">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ComingSoon page="activity" accent="sakura" kana="イベント" />;
}
