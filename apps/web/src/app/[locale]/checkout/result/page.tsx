import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { z } from "zod";

import { CertificateResult } from "@/components/store/certificate-result";
import { OrderView } from "@/components/store/order-view";
import { SignInDialog } from "@/components/store/sign-in-dialog";
import { TransitionLink } from "@/components/store/transition-link";

const id = z.uuid();

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/checkout/result">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  return { title: t("result"), robots: { index: false } };
}

export default async function CheckoutResultPage({
  params,
  searchParams,
}: PageProps<"/[locale]/checkout/result">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("checkout");
  const found = await searchParams;
  const order = id.safeParse(found.order);
  const certificate = id.safeParse(found.certificate);
  return (
    <div className="wrap py-8 sm:py-12">
      <h1 className="rise display mb-8 text-6xl sm:text-8xl">{t("result")}</h1>
      {order.success ? (
        <OrderView id={order.data} paying />
      ) : certificate.success ? (
        <CertificateResult id={certificate.data} />
      ) : (
        <div className="cel max-w-2xl space-y-4 bg-sun p-5 sm:p-6">
          <p className="text-lg font-extrabold">{t("resultUnknown")}</p>
          <TransitionLink href="/account/orders" transitionLabel="マイページ" className="btn btn-paper">
            {t("toOrders")}
          </TransitionLink>
        </div>
      )}
      <SignInDialog />
    </div>
  );
}
