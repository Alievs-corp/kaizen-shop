import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { OrdersList } from "@/components/store/orders-list";
import { PageHero } from "@/components/store/page-hero";
import { SignInDialog } from "@/components/store/sign-in-dialog";

export async function generateMetadata({ params }: PageProps<"/[locale]/account/orders">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "orders" });
  return { title: t("title"), robots: { index: false } };
}

export default async function OrdersPage({ params }: PageProps<"/[locale]/account/orders">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("orders");
  return (
    <>
      <PageHero title={t("title")} text={t("text")} kana="マイページ" accent="cobalt" />
      <div className="wrap py-8 sm:py-12">
        <OrdersList />
      </div>
      <SignInDialog />
    </>
  );
}
