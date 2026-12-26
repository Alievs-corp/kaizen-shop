import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { AccountAddresses } from "@/components/store/account-addresses";
import { PageHero } from "@/components/store/page-hero";
import { SignInDialog } from "@/components/store/sign-in-dialog";

export async function generateMetadata({ params }: PageProps<"/[locale]/account/addresses">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: t("pages.addresses"), robots: { index: false } };
}

export default async function AddressesPage({ params }: PageProps<"/[locale]/account/addresses">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("account");
  return (
    <>
      <PageHero title={t("pages.addresses")} text={t("addressesText")} kana="マイページ" accent="cobalt" />
      <div className="wrap py-8 sm:py-12">
        <AccountAddresses />
      </div>
      <SignInDialog />
    </>
  );
}
