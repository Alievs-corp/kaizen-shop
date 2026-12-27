import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { CertificateShop } from "@/components/store/certificate-shop";
import { PageHero } from "@/components/store/page-hero";
import { SignInDialog } from "@/components/store/sign-in-dialog";
import { TransitionLink } from "@/components/store/transition-link";
import { getCertificateOffer } from "@/lib/api/store";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[locale]/gift-certificates">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "certificates" });
  return pageMetadata({ locale, path: "/gift-certificates", title: t("title"), description: t("description") });
}

export default async function GiftCertificatesPage({ params }: PageProps<"/[locale]/gift-certificates">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, offer] = await Promise.all([getTranslations("certificates"), getCertificateOffer(locale)]);
  return (
    <>
      <PageHero title={t("title")} text={t("text")} kana="ギフト" accent="sakura" />
      <div className="wrap py-8 sm:py-12">
        {offer && offer.amounts.length > 0 ? (
          <CertificateShop offer={offer} />
        ) : (
          <div className="flex max-w-2xl flex-col items-start gap-4">
            <p className="text-lg font-extrabold">{t(offer ? "notOnSale" : "offerFailed")}</p>
            <TransitionLink href="/account/certificates" transitionLabel="マイページ" className="chip min-h-11">
              {t("mine")}
            </TransitionLink>
          </div>
        )}
      </div>
      <SignInDialog />
    </>
  );
}
