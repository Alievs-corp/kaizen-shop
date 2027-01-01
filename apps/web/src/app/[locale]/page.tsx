import type { Metadata } from "next";
import { ArrowRight, Calendar, Cup, Gift, Location, TaskSquare, VideoPlay, type Icon } from "iconsax-reactjs";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Marquee } from "@/components/motion/marquee";
import { Layer, PointerParallax } from "@/components/motion/parallax";
import { JsonLd } from "@/components/store/json-ld";
import { MysteryToy } from "@/components/store/mystery-toy";
import { accentFor, ProductCard } from "@/components/store/product-card";
import { SectionHead } from "@/components/store/section-head";
import { SpeedLines } from "@/components/store/speed-lines";
import { StoreImage } from "@/components/store/store-image";
import { TransitionLink } from "@/components/store/transition-link";
import { getBranches, getCategories, getFranchises, getProducts, getSettings } from "@/lib/api/store";
import type { ProductSummary } from "@/lib/api/types";
import { pageMetadata } from "@/lib/seo";
import { siteJsonLd } from "@/lib/store-data";
import { cn, latinNameLang } from "@/lib/utils";

const ranks = [
  { key: "kohai", name: "Kohai", height: "h-28", tone: "bg-paper text-ink" },
  { key: "senpai", name: "Senpai", height: "h-40", tone: "bg-mint text-ink" },
  { key: "sensei", name: "Sensei", height: "h-52", tone: "bg-sakura text-ink" },
  { key: "shogun", name: "Şogun", height: "h-64", tone: "bg-sun text-ink" },
] as const;

const activities: { key: "meetups" | "movies" | "giveaways" | "quests"; icon: Icon; tilt: string }[] = [
  { key: "meetups", icon: Calendar, tilt: "-rotate-2" },
  { key: "movies", icon: VideoPlay, tilt: "rotate-1" },
  { key: "giveaways", icon: Gift, tilt: "-rotate-1" },
  { key: "quests", icon: TaskSquare, tilt: "rotate-2" },
];

const panelShapes = [
  "col-span-2 row-span-2",
  "col-span-2 lg:col-span-1",
  "col-span-2 lg:col-span-1",
  "col-span-1",
  "col-span-1",
  "col-span-2 lg:col-span-4",
];

function Ribbon({ words, tone }: { words: string[]; tone: string }) {
  return (
    <Marquee className={cn("border-y-2 border-ink py-2.5", tone)} duration={32}>
      {[...words, ...words].map((word, index) => (
        <span key={`${word}-${index}`} className="flex items-center">
          <span className="display px-5 text-3xl whitespace-nowrap sm:text-4xl">{word}</span>
          <span aria-hidden className="size-3 rotate-45 bg-current" />
        </span>
      ))}
    </Marquee>
  );
}

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const metadata = pageMetadata({ locale, path: "/", title: t("title"), description: t("description") });
  return { ...metadata, title: { absolute: t("title") } };
}

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, categories, franchises, fresh, popular, branches, settings] = await Promise.all([
    getTranslations("home"),
    getCategories(locale),
    getFranchises(locale),
    getProducts(locale, { sort: "newest", size: 24 }),
    getProducts(locale, { sort: "popular", size: 8 }),
    getBranches(locale),
    getSettings(locale),
  ]);

  const everything: ProductSummary[] = [...popular.content, ...fresh.content];
  const arrivals = fresh.content.filter((product) => product.isNew).slice(0, 4);
  const newest = arrivals.length > 0 ? arrivals : fresh.content.slice(0, 4);
  const stickers = popular.content.filter((product) => product.imageUrl).slice(0, 2);
  const ribbon = t.raw("ribbon") as string[];
  const [firstLine, ...restLines] = t("title").split(", ");
  const imageForCategory = (slug: string) =>
    everything.find((product) => product.category.slug === slug && product.imageUrl)?.imageUrl ?? null;

  return (
    <>
      <JsonLd data={siteJsonLd(settings, locale)} />
      <section className="tint-cobalt tint-field relative overflow-hidden border-b-2 border-ink">
        <SpeedLines className="absolute inset-0 h-full w-full text-cobalt-deep" />
        <PointerParallax className="wrap relative grid items-center gap-6 pt-10 pb-0 lg:min-h-[min(44rem,calc(100vh-5rem))] lg:grid-cols-[1.15fr_1fr] lg:pt-6">
          <div className="relative z-10 pb-4 lg:pb-16">
            <p className="rise mb-5 inline-flex -rotate-2 items-center gap-2 rounded-full border-2 border-ink bg-sun px-4 py-1.5 text-sm font-extrabold text-ink shadow-cel-sm">
              <span className="sfx">カイゼン</span>
              {t("eyebrow")}
            </p>
            <h1 className="display text-[clamp(3.5rem,13vw,7.5rem)] text-balance lg:text-[clamp(4rem,8vw,7.5rem)]">
              <span className="rise block" style={{ ["--rise-delay" as string]: "90ms" }}>
                {firstLine}
              </span>
              {restLines.length > 0 && (
                <span className="rise block text-sun" style={{ ["--rise-delay" as string]: "200ms" }}>
                  {restLines.join(", ")}
                </span>
              )}
            </h1>
            <p
              className="rise mt-6 max-w-lg text-base leading-relaxed font-medium sm:text-lg"
              style={{ ["--rise-delay" as string]: "320ms" }}
            >
              {t("subtitle")}
            </p>
            <div className="rise mt-8 flex flex-wrap gap-4" style={{ ["--rise-delay" as string]: "420ms" }}>
              <TransitionLink href="/catalog" className="btn btn-sun group" transitionLabel="カタログ">
                {t("shop")}
                <ArrowRight size={20} className="transition-transform duration-300 ease-pop group-hover:translate-x-1.5" />
              </TransitionLink>
              <TransitionLink href="/mystery-box" className="btn btn-paper" transitionLabel="ミステリー">
                <Gift size={20} />
                {t("box")}
              </TransitionLink>
            </div>
          </div>

          <div className="relative mx-auto h-[26rem] w-full max-w-lg self-end sm:h-[32rem] lg:h-[40rem]">
            <Layer depth={-18} className="absolute inset-0">
              <span className="absolute top-[8%] left-1/2 aspect-square w-[82%] -translate-x-1/2 rounded-full border-2 border-ink bg-sakura" />
              <span aria-hidden className="halftone spin-slow absolute top-[2%] left-1/2 aspect-square w-[96%] -translate-x-1/2 rounded-full text-sun [mask-position:center]" />
            </Layer>
            <Layer depth={14} className="absolute inset-0">
              <Image
                src="/brand/mascot.webp"
                alt=""
                fill
                priority
                fetchPriority="high"
                sizes="(min-width: 1024px) 32rem, 90vw"
                className="rise object-contain object-bottom"
              />
            </Layer>
            <Layer depth={36} className="absolute inset-0">
              <span aria-hidden className="sfx absolute top-[6%] right-0 rotate-12 text-3xl text-sun sm:text-5xl">
                ドキドキ
              </span>
              {stickers.map((product, index) => (
                <TransitionLink
                  key={product.id}
                  href={`/product/${product.slug}`}
                  aria-label={product.name}
                  className={cn(
                    "float absolute block size-24 overflow-hidden rounded-cel border-2 border-ink bg-paper p-1.5 shadow-cel transition-[scale] duration-300 ease-pop hover:scale-110 sm:size-32",
                    index === 0 ? "top-[24%] -left-1 -rotate-6 sm:left-0" : "right-0 bottom-[16%] rotate-6",
                  )}
                  style={{ ["--float-delay" as string]: `${index * -2.4}s` }}
                >
                  <StoreImage src={product.imageUrl ?? ""} alt="" fill sizes="8rem" className="object-contain p-2" />
                </TransitionLink>
              ))}
            </Layer>
          </div>
        </PointerParallax>
      </section>

      <div className="relative z-10 overflow-hidden py-6">
        <div className="-mx-6 -rotate-2">
          <Ribbon words={ribbon} tone="bg-sun text-ink" />
        </div>
        <div className="-mx-6 -mt-3 rotate-[1.4deg]">
          <Marquee className="border-y-2 border-ink bg-night py-2 text-paper" reverse duration={40}>
            {[...franchises, ...franchises, ...franchises].map((franchise, index) => (
              <span key={`${franchise.id}-${index}`} className="flex items-center">
                <span lang={latinNameLang(franchise.name)} className="display px-5 text-2xl whitespace-nowrap">
                  {franchise.name}
                </span>
                <span aria-hidden className="size-2.5 rounded-full bg-sakura" />
              </span>
            ))}
          </Marquee>
        </div>
      </div>

      {categories.length > 0 && (
        <section className="wrap py-14 sm:py-20">
          <SectionHead title={t("categories")} kana="カテゴリー" href="/catalog" action={t("seeAll")} />
          <div className="grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[13rem] sm:gap-4 lg:grid-cols-4">
            {categories.slice(0, 6).map((category, index) => {
              const image = category.imageUrl ?? imageForCategory(category.slug);
              return (
                <div key={category.id} className={cn("reveal", panelShapes[index])} style={{ ["--i" as string]: index % 3 }}>
                  <TransitionLink
                    href={`/catalog?category=${category.slug}`}
                    transitionLabel={category.name}
                    className={cn(
                      `tint-${category.accent} tint-field group relative flex h-full flex-col justify-between overflow-hidden rounded-cel border-2 border-ink p-4 transition-shadow hover:shadow-cel-lg sm:p-5`,
                    )}
                  >
                    <span aria-hidden className="shade" />
                    {image && (
                      <span className="absolute right-0 bottom-0 h-[78%] w-[62%] transition-transform duration-500 ease-pop group-hover:scale-115 group-hover:-rotate-6">
                        <StoreImage
                          src={image}
                          alt=""
                          fill
                          sizes="(min-width: 1024px) 30rem, 50vw"
                          className="object-contain object-right-bottom p-2"
                        />
                      </span>
                    )}
                    <span aria-hidden className="shine" />
                    <span
                      className={cn(
                        "display relative max-w-[80%]",
                        index === 0 ? "text-5xl sm:text-7xl" : "text-3xl sm:text-4xl",
                      )}
                    >
                      {category.name}
                    </span>
                    <span className="relative flex size-10 items-center justify-center rounded-full border-2 border-ink bg-paper text-ink transition-transform duration-300 ease-pop group-hover:-rotate-45">
                      <ArrowRight size={18} />
                    </span>
                  </TransitionLink>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {newest.length > 0 && (
        <section className="bg-mist py-14 sm:py-20">
          <div className="wrap">
            <SectionHead title={t("newArrivals")} kana="ニュー" href="/catalog?sort=newest" action={t("seeAll")} />
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {newest.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))}
            </div>
          </div>
        </section>
      )}

      {franchises.length > 0 && (
        <section className="wrap py-14 sm:py-20">
          <SectionHead title={t("universes")} kana="ワールド" />
          <ul className="flex snap-x gap-4 overflow-x-auto pt-2 pb-4 lg:grid lg:grid-cols-4 lg:overflow-visible">
            {franchises.map((franchise, index) => (
              <li key={franchise.id} className="reveal w-64 shrink-0 snap-start lg:w-auto" style={{ ["--i" as string]: index }}>
                <TransitionLink
                  href={`/catalog?franchise=${franchise.slug}`}
                  transitionLabel={franchise.name}
                  className={cn(
                    `tint-${franchise.accent ?? accentFor(franchise.slug)} tint-field group relative flex h-80 flex-col justify-end overflow-hidden rounded-cel border-2 border-ink p-5 transition-transform duration-300 ease-pop hover:-translate-y-2`,
                    index % 2 === 0 ? "-skew-y-2" : "skew-y-2",
                  )}
                >
                  <span aria-hidden className="shade" />
                  <span aria-hidden className="halftone absolute top-0 right-0 h-1/2 w-2/3 text-paper opacity-40" />
                  {everything.find((product) => product.franchise?.slug === franchise.slug)?.imageUrl && (
                    <span className="absolute inset-x-6 top-3 bottom-24 transition-transform duration-500 ease-pop group-hover:scale-110 group-hover:rotate-3">
                      <StoreImage
                        src={everything.find((product) => product.franchise?.slug === franchise.slug)?.imageUrl ?? ""}
                        alt=""
                        fill
                        sizes="16rem"
                        className="object-contain"
                      />
                    </span>
                  )}
                  <span lang={latinNameLang(franchise.name)} className="display relative text-4xl">
                    {franchise.name}
                  </span>
                </TransitionLink>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="tint-sun tint-field relative overflow-hidden border-y-2 border-ink">
        <SpeedLines className="absolute inset-0 h-full w-full text-sun-deep" />
        <div className="wrap relative grid items-center gap-10 py-16 sm:py-24 lg:grid-cols-2">
          <div className="reveal">
            <p aria-hidden className="sfx mb-3 text-lg">
              ミステリーボックス
            </p>
            <h2 className="display text-6xl sm:text-8xl">{t("mysteryTitle")}</h2>
            <p className="mt-5 max-w-md text-lg font-medium">{t("mysteryText")}</p>
            <TransitionLink href="/mystery-box" className="btn btn-cobalt mt-8" transitionLabel="ミステリー">
              {t("mysteryMore")}
              <ArrowRight size={20} />
            </TransitionLink>
          </div>
          <MysteryToy label={t("mysteryShake")} />
        </div>
      </section>

      {popular.content.length > 0 && (
        <section className="wrap py-14 sm:py-20">
          <SectionHead title={t("popular")} kana="にんき" href="/catalog?sort=popular" action={t("seeAll")} />
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {popular.content.slice(0, 8).map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} />
            ))}
          </div>
        </section>
      )}

      <section className="tint-sakura tint-field relative overflow-hidden border-y-2 border-ink py-16 sm:py-24">
        <div aria-hidden className="halftone absolute top-0 right-0 h-2/5 w-1/3 text-sakura-deep" />
        <div className="wrap relative">
          <div className="reveal mb-10 max-w-2xl">
            <p aria-hidden className="sfx mb-3 text-lg">
              イベント
            </p>
            <h2 lang="en" className="display text-6xl sm:text-8xl">
              {t("activityTitle")}
            </h2>
            <p className="mt-4 text-lg font-bold">{t("activityText")}</p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {activities.map(({ key, icon: ActivityIcon, tilt }, index) => (
              <li key={key} className="reveal" style={{ ["--i" as string]: index }}>
                <div className={cn("cel h-full bg-paper p-6 text-ink transition-transform duration-300 ease-pop hover:scale-105 hover:rotate-0", tilt)}>
                  <ActivityIcon size={40} variant="Bulk" className="text-cobalt" />
                  <h3 className="display mt-4 text-3xl">{t(`activity.${key}`)}</h3>
                  <p className="mt-2 font-medium text-ink-soft">{t(`activity.${key}Text`)}</p>
                </div>
              </li>
            ))}
          </ul>
          <TransitionLink href="/activity" className="btn btn-paper mt-10" transitionLabel="イベント">
            {t("activityMore")}
            <ArrowRight size={20} />
          </TransitionLink>
        </div>
      </section>

      <section className="relative overflow-hidden bg-cobalt pt-16 text-paper sm:pt-24">
        <SpeedLines className="absolute inset-0 h-full w-full text-cobalt-deep" />
        <div className="wrap relative">
          <div className="reveal max-w-2xl">
            <Cup size={48} variant="Bulk" className="mb-3 text-sun" />
            <h2 className="display text-6xl sm:text-8xl">{t("loyaltyTitle")}</h2>
            <p className="mt-4 text-lg font-medium">{t("loyaltyText")}</p>
          </div>
          <ol className="mt-12 grid grid-cols-4 items-end gap-2 sm:gap-4">
            {ranks.map((rank, index) => (
              <li key={rank.key} className="reveal" style={{ ["--i" as string]: index }}>
                <div
                  className={cn(
                    "flex flex-col justify-between rounded-t-cel border-2 border-b-0 border-ink p-2.5 transition-transform duration-300 ease-pop hover:-translate-y-2 sm:p-5",
                    rank.height,
                    rank.tone,
                  )}
                >
                  <span lang="en" className="display text-2xl sm:text-5xl">
                    {rank.name}
                  </span>
                  <span className="text-[0.6875rem] leading-tight font-extrabold sm:text-sm">
                    {t(`ranks.${rank.key}`)}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {branches.length > 0 && (
        <section className="wrap py-14 sm:py-20">
          <SectionHead title={t("branchesTitle")} kana="ショップ" href="/branches" action={t("branchesMore")} />
          <p className="reveal -mt-4 mb-8 max-w-xl font-medium text-ink-soft">{t("branchesText")}</p>
          <ul className="grid gap-4 md:grid-cols-2">
            {branches.slice(0, 4).map((branch, index) => (
              <li key={branch.id} className="reveal" style={{ ["--i" as string]: index }}>
                <div className="cel group flex items-start gap-4 bg-paper p-5">
                  <span className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-ink bg-mint transition-transform duration-300 ease-pop group-hover:-translate-y-1">
                    <Location size={24} variant="Bold" />
                  </span>
                  <div>
                    <h3 className="text-lg font-extrabold">{branch.name}</h3>
                    <p className="text-ink-soft">{[branch.address, branch.city].filter(Boolean).join(", ")}</p>
                    <p className="mt-1 text-sm font-bold">{branch.openingHours}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
