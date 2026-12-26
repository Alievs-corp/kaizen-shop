import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { MyBoxesView } from "@/components/store/my-boxes-view";
import { PageHero } from "@/components/store/page-hero";
import { SignInDialog } from "@/components/store/sign-in-dialog";

export async function generateMetadata({ params }: PageProps<"/[locale]/account/mystery-boxes">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "myBoxes" });
  return { title: t("title"), robots: { index: false } };
}

export default async function MyBoxesPage({ params }: PageProps<"/[locale]/account/mystery-boxes">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("myBoxes");
  return (
    <>
      <PageHero title={t("title")} text={t("text")} kana="マイボックス" accent="cobalt" />
      <div className="wrap py-8 sm:py-12">
        <MyBoxesView />
      </div>
      <SignInDialog />
    </>
  );
}
