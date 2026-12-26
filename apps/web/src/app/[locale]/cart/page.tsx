import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { CartView } from "@/components/store/cart-view";
import { SignInDialog } from "@/components/store/sign-in-dialog";

export async function generateMetadata({ params }: PageProps<"/[locale]/cart">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "cart" });
  return { title: t("title"), robots: { index: false } };
}

export default async function CartPage({ params }: PageProps<"/[locale]/cart">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("cart");

  return (
    <div className="wrap py-8 sm:py-12">
      <h1 className="rise display mb-8 text-6xl sm:text-8xl">{t("title")}</h1>
      <CartView />
      <SignInDialog />
    </div>
  );
}
