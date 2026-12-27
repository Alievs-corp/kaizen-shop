import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { OrderView } from "@/components/store/order-view";
import { PageHero } from "@/components/store/page-hero";
import { SignInDialog } from "@/components/store/sign-in-dialog";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/account/orders/[id]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "orders" });
  return { title: t("title"), robots: { index: false } };
}

export default async function OrderPage({ params }: PageProps<"/[locale]/account/orders/[id]">) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("orders");
  return (
    <>
      <PageHero title={t("title")} text={t("detailText")} kana="マイページ" accent="cobalt" />
      <div className="wrap py-8 sm:py-12">
        <OrderView id={encodeURIComponent(id)} />
      </div>
      <SignInDialog />
    </>
  );
}
