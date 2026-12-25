import type { Metadata } from "next";
import { ArrowDown2 } from "iconsax-reactjs";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { PageHero } from "@/components/store/page-hero";
import { SupportDesk } from "@/components/store/support-desk";
import { TransitionLink } from "@/components/store/transition-link";
import { getFaq } from "@/lib/api/store";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[locale]/support">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "support" });
  return pageMetadata({ locale, path: "/support", title: t("title"), description: t("description") });
}

export default async function SupportPage({ params }: PageProps<"/[locale]/support">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, faq] = await Promise.all([getTranslations("support"), getFaq(locale)]);

  return (
    <>
      <PageHero title={t("title")} text={t("text")} kana="ヘルプ" accent="mint" />
      <SupportDesk>
        <section className="min-w-0">
          <h2 className="display text-4xl sm:text-5xl">{t("faqTitle")}</h2>
          {faq.length > 0 ? (
            <ul className="mt-6 space-y-3">
              {faq.map((entry) => (
                <li key={entry.id}>
                  <details className="group rounded-cel border-2 border-ink bg-paper">
                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-extrabold">
                      <span className="min-w-0 break-words">{entry.question}</span>
                      <ArrowDown2
                        size={18}
                        className="shrink-0 transition-transform duration-200 group-open:rotate-180"
                      />
                    </summary>
                    <p className="px-4 pb-4 font-medium break-words whitespace-pre-wrap">{entry.answer}</p>
                  </details>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 font-medium">{t("faqEmpty")}</p>
          )}
          <TransitionLink href="/contact" className="btn btn-paper mt-6" transitionLabel="トーク">
            {t("toContact")}
          </TransitionLink>
        </section>
      </SupportDesk>
    </>
  );
}
