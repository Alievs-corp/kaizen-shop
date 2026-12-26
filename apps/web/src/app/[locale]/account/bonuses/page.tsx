import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { AccountBonuses } from "@/components/store/account-bonuses";
import { PageHero } from "@/components/store/page-hero";
import { SignInDialog } from "@/components/store/sign-in-dialog";

export async function generateMetadata({ params }: PageProps<"/[locale]/account/bonuses">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: t("pages.bonuses"), robots: { index: false } };
}

export default async function BonusesPage({ params }: PageProps<"/[locale]/account/bonuses">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("account");
  return (
    <>
      <PageHero title={t("pages.bonuses")} text={t("bonusesText")} kana="マイページ" accent="cobalt" />
      <div className="wrap py-8 sm:py-12">
        <AccountBonuses />
      </div>
      <SignInDialog />
    </>
  );
}
