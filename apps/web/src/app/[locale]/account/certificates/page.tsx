import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { AccountCertificates } from "@/components/store/account-certificates";
import { PageHero } from "@/components/store/page-hero";
import { SignInDialog } from "@/components/store/sign-in-dialog";

export async function generateMetadata({ params }: PageProps<"/[locale]/account/certificates">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: t("pages.certificates"), robots: { index: false } };
}

export default async function CertificatesPage({ params }: PageProps<"/[locale]/account/certificates">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("account");
  return (
    <>
      <PageHero title={t("pages.certificates")} text={t("certificatesText")} kana="マイページ" accent="sakura" />
      <div className="wrap py-8 sm:py-12">
        <AccountCertificates />
      </div>
      <SignInDialog />
    </>
  );
}
