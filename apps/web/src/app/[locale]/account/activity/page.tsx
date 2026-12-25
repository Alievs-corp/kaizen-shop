import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { MyActivity } from "@/components/store/my-activity";
import { PageHero } from "@/components/store/page-hero";
import { SignInDialog } from "@/components/store/sign-in-dialog";

export async function generateMetadata({ params }: PageProps<"/[locale]/account/activity">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "myActivity" });
  return { title: t("title"), robots: { index: false } };
}

export default async function MyActivityPage({ params }: PageProps<"/[locale]/account/activity">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("myActivity");
  return (
    <>
      <PageHero title={t("title")} text={t("text")} kana="マイページ" accent="cobalt" />
      <div className="wrap py-10 sm:py-14">
        <MyActivity />
      </div>
      <SignInDialog />
    </>
  );
}
