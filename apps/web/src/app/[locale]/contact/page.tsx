import type { Metadata } from "next";
import { ArrowRight, Call, Location, Sms, type Icon } from "iconsax-reactjs";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { PageHero } from "@/components/store/page-hero";
import { socialLinks } from "@/components/store/socials";
import { TransitionLink } from "@/components/store/transition-link";
import { getSettings } from "@/lib/api/store";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  return pageMetadata({ locale, path: "/contact", title: t("title"), description: t("description") });
}

export default async function ContactPage({ params }: PageProps<"/[locale]/contact">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, settings] = await Promise.all([getTranslations("contact"), getSettings(locale)]);
  const socials = socialLinks(settings);
  const directEntries: { label: string; value: string; href?: string; icon: Icon }[] = [
    { label: t("phone"), value: settings.phone, href: `tel:${settings.phone}`, icon: Call },
    { label: t("email"), value: settings.email, href: `mailto:${settings.email}`, icon: Sms },
    { label: t("address"), value: settings.address, icon: Location },
  ];
  const direct = directEntries.filter((entry) => entry.value);

  return (
    <>
      <PageHero title={t("title")} text={t("text")} kana="トーク" accent="sakura" />
      <div className="wrap space-y-14 py-10 sm:py-14">
        {direct.length > 0 && (
          <section>
            <h2 className="display mb-6 text-4xl sm:text-5xl">{t("direct")}</h2>
            <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {direct.map(({ label, value, href, icon: EntryIcon }) => (
                <li key={label} className="cel flex items-start gap-4 bg-paper p-5">
                  <span className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-ink bg-sun">
                    <EntryIcon size={24} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-ink-soft">{label}</h3>
                    {href ? (
                      <a href={href} className="flex min-h-11 items-center text-lg font-extrabold break-all">
                        {value}
                      </a>
                    ) : (
                      <p className="mt-2 text-lg font-extrabold">{value}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
        {socials.length > 0 && (
          <section>
            <h2 className="display mb-6 text-4xl sm:text-5xl">{t("socials")}</h2>
            <ul className="flex flex-wrap gap-4">
              {socials.map(({ href, label, icon: SocialIcon }) => (
                <li key={label}>
                  <a href={href} target="_blank" rel="noopener noreferrer" className="btn btn-paper">
                    <SocialIcon size={22} />
                    <span lang="en">{label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
        {direct.length === 0 && socials.length === 0 && <p className="text-lg font-bold">{t("empty")}</p>}
        <section className="cel bg-mist p-6 sm:p-8">
          <h2 className="display text-4xl sm:text-5xl">{t("visit")}</h2>
          <p className="mt-3 max-w-xl font-medium">{t("visitText")}</p>
          <TransitionLink href="/branches" className="btn btn-sun mt-6" transitionLabel="ショップ">
            {t("toBranches")}
            <ArrowRight size={20} />
          </TransitionLink>
        </section>
      </div>
    </>
  );
}
