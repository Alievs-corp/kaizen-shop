import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { BranchFinder } from "@/components/store/branch-finder";
import { JsonLd } from "@/components/store/json-ld";
import { PageHero } from "@/components/store/page-hero";
import { TransitionLink } from "@/components/store/transition-link";
import { getBranches, getSettings } from "@/lib/api/store";
import { pageMetadata } from "@/lib/seo";
import { branchesJsonLd } from "@/lib/store-data";

export async function generateMetadata({ params }: PageProps<"/[locale]/branches">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "branches" });
  return pageMetadata({ locale, path: "/branches", title: t("title"), description: t("description") });
}

export default async function BranchesPage({ params }: PageProps<"/[locale]/branches">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, branches, settings] = await Promise.all([
    getTranslations("branches"),
    getBranches(locale),
    getSettings(locale),
  ]);

  return (
    <>
      <PageHero title={t("title")} text={t("text")} kana="ショップ" accent="mint" />
      {branches.length > 0 ? (
        <>
          <JsonLd data={branchesJsonLd(branches, settings, locale)} />
          <BranchFinder branches={branches} />
        </>
      ) : (
        <section className="wrap flex flex-col items-center gap-6 py-14 text-center">
          <Image src="/brand/mascot.webp" alt="" width={320} height={650} className="h-64 w-auto object-contain" />
          <p className="max-w-md text-lg font-bold">{t("empty")}</p>
          <TransitionLink href="/contact" className="btn btn-sun">
            {t("toContact")}
          </TransitionLink>
        </section>
      )}
    </>
  );
}
