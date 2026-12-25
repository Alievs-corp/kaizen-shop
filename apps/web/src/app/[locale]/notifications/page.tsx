import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { NotificationList } from "@/components/store/notification-list";
import { PageHero } from "@/components/store/page-hero";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[locale]/notifications">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "notifications" });
  return {
    ...pageMetadata({ locale, path: "/notifications", title: t("title"), description: t("text") }),
    robots: { index: false },
  };
}

export default async function NotificationsPage({ params }: PageProps<"/[locale]/notifications">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("notifications");

  return (
    <>
      <PageHero title={t("title")} text={t("text")} kana="おしらせ" accent="cobalt" />
      <NotificationList />
    </>
  );
}
