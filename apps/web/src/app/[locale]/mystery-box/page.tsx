import type { Metadata } from "next";
import { Box1 } from "iconsax-reactjs";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { BoxCard } from "@/components/store/box-card";
import { PageHero } from "@/components/store/page-hero";
import { TransitionLink } from "@/components/store/transition-link";
import { Link } from "@/i18n/navigation";
import { getMysteryBoxes } from "@/lib/api/store";
import { boxesHref, boxThemes, readBoxFilters, selectBoxes } from "@/lib/mystery-boxes";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[locale]/mystery-box">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "mysteryBox" });
  return pageMetadata({ locale, path: "/mystery-box", title: t("title"), description: t("description") });
}

export default async function MysteryBoxPage({ params, searchParams }: PageProps<"/[locale]/mystery-box">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const filters = readBoxFilters(await searchParams);
  const [t, catalog, boxes] = await Promise.all([
    getTranslations("mysteryBox"),
    getTranslations("catalog"),
    getMysteryBoxes(locale),
  ]);
  const themes = boxThemes(boxes, t("mixed"));
  const shown = selectBoxes(boxes, filters);
  const rows = [
    {
      label: t("theme"),
      visible: themes.length > 1 || filters.theme !== undefined,
      options: [
        { name: catalog("all"), href: boxesHref(filters, { theme: undefined }), selected: !filters.theme },
        ...themes.map(({ slug, name }) => ({
          name,
          href: boxesHref(filters, { theme: slug }),
          selected: filters.theme === slug,
        })),
      ],
    },
    {
      label: t("price"),
      visible: boxes.length > 1,
      options: [
        { name: t("featured"), sort: "featured" as const },
        { name: catalog("priceAsc"), sort: "price_asc" as const },
        { name: catalog("priceDesc"), sort: "price_desc" as const },
      ].map(({ name, sort }) => ({ name, href: boxesHref(filters, { sort }), selected: filters.sort === sort })),
    },
  ].filter((row) => row.visible);

  return (
    <>
      <PageHero title={t("title")} text={t("text")} kana="ミステリー" accent="sun">
        <TransitionLink href="/account/mystery-boxes" className="btn btn-paper mt-6" transitionLabel="マイボックス">
          <Box1 size={20} />
          {t("mine")}
        </TransitionLink>
      </PageHero>

      <div className="wrap py-8">
        {boxes.length === 0 ? (
          <div className="flex flex-col items-center gap-5 py-12 text-center">
            <Image src="/brand/mascot.webp" alt="" width={140} height={284} />
            <p className="text-lg font-extrabold">{t("empty")}</p>
            <TransitionLink href="/catalog" className="btn btn-sun" transitionLabel="カタログ">
              {catalog("title")}
            </TransitionLink>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {rows.map((row) => (
                <div key={row.label} role="group" aria-label={row.label} className="flex items-center gap-3">
                  <span aria-hidden className="w-20 shrink-0 text-xs font-extrabold text-ink-soft uppercase">
                    {row.label}
                  </span>
                  <div className="flex gap-2 overflow-x-auto py-1">
                    {row.options.map((option) => (
                      <Link
                        key={option.href}
                        href={option.href}
                        aria-current={option.selected}
                        className="chip min-h-11"
                        scroll={false}
                      >
                        {option.name}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-6 mb-5 font-extrabold" aria-live="polite">
              {t("count", { count: shown.length })}
            </p>
            {shown.length === 0 ? (
              <div className="flex flex-col items-center gap-5 py-12 text-center">
                <p className="text-lg font-extrabold">{t("noMatch")}</p>
                <Link href="/mystery-box" className="btn btn-sun">
                  {t("all")}
                </Link>
              </div>
            ) : (
              <ul key={boxesHref(filters, {})} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {shown.map((box, index) => (
                  <li key={box.id} className="rise" style={{ ["--rise-delay" as string]: `${(index % 6) * 55}ms` }}>
                    <BoxCard box={box} priority={index < 3} />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </>
  );
}
