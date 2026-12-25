import type { Metadata } from "next";
import { Heart } from "iconsax-reactjs";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ComingSoon } from "@/components/store/coming-soon";
import { TransitionLink } from "@/components/store/transition-link";

export async function generateMetadata({ params }: PageProps<"/[locale]/account">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "soon.account" });
  return { title: t("title"), robots: { index: false } };
}

export default async function AccountPage({ params }: PageProps<"/[locale]/account">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("nav");
  return (
    <ComingSoon page="account" accent="cobalt" kana="マイページ">
      <TransitionLink href="/favourites" className="btn btn-sun mt-8 mr-4" transitionLabel="お気に入り">
        <Heart size={20} />
        {t("favourites")}
      </TransitionLink>
    </ComingSoon>
  );
}
