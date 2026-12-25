import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Tilt } from "@/components/motion/tilt";
import { BoxPicture } from "@/components/store/box-picture";
import { SectionHead } from "@/components/store/section-head";
import { StoreImage } from "@/components/store/store-image";
import { TransitionLink } from "@/components/store/transition-link";
import { getMysteryBox } from "@/lib/api/store";
import { formatPrice } from "@/lib/money";
import { boxesHref, boxState, mixedTheme } from "@/lib/mystery-boxes";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

const stateTone = { available: "bg-mint", soldOut: "bg-mist-deep", unavailable: "bg-mist-deep" };

export async function generateMetadata({ params }: PageProps<"/[locale]/mystery-box/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const detail = await getMysteryBox(locale, slug);
  if (!detail) return {};
  const t = await getTranslations({ locale, namespace: "mysteryBox" });
  return pageMetadata({
    locale,
    path: `/mystery-box/${detail.box.slug}`,
    title: detail.box.name,
    description: detail.description.slice(0, 160) || t("description"),
    image: detail.box.imageUrl,
  });
}

export default async function BoxPage({ params }: PageProps<"/[locale]/mystery-box/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const detail = await getMysteryBox(locale, slug);
  if (!detail) notFound();
  const { box, description, possibleItems } = detail;
  const [t, cart] = await Promise.all([getTranslations("mysteryBox"), getTranslations("cart")]);
  const state = boxState(box);
  const theme = box.theme?.name ?? t("mixed");

  return (
    <>
      <div className="wrap grid gap-8 py-6 lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:py-12">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Tilt strength={5}>
            <div className={cn(`cel tint-${box.accent} tint-field relative aspect-square overflow-hidden`)}>
              <span aria-hidden className="shade" />
              <BoxPicture box={box} priority sizes="(min-width: 1024px) 640px, 100vw" />
            </div>
          </Tilt>
        </div>

        <div className="space-y-6">
          <TransitionLink
            href={boxesHref({ sort: "featured" }, { theme: box.theme?.slug ?? mixedTheme })}
            transitionLabel="ミステリー"
            className="chip min-h-11"
          >
            {theme}
          </TransitionLink>
          <h1 className="rise display text-5xl text-balance sm:text-7xl">{box.name}</h1>
          <p className="display text-6xl">{formatPrice(box.price)}</p>
          <p
            className={cn(
              "inline-flex items-center rounded-full border-2 border-ink px-3 py-1 text-sm font-extrabold",
              stateTone[state],
            )}
          >
            {t(state)}
          </p>

          {box.seriesLimit !== null && box.remaining !== null && (
            <div className="cel space-y-3 bg-paper p-5">
              <p className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-extrabold">{t("limited")}</span>
                <span className="font-bold text-ink-soft">
                  {t("remaining", { remaining: box.remaining, limit: box.seriesLimit })}
                </span>
              </p>
              <div aria-hidden className="h-4 overflow-hidden rounded-full border-2 border-ink bg-mist">
                <div
                  className="h-full origin-left bg-sakura"
                  style={{ transform: `scaleX(${box.remaining / box.seriesLimit})` }}
                />
              </div>
            </div>
          )}

          <dl className="overflow-hidden rounded-cel border-2 border-ink">
            {[
              { name: t("inside"), value: t("items", { count: box.itemCount }) },
              { name: t("value"), value: formatPrice(box.approximateValue) },
            ].map((fact) => (
              <div key={fact.name} className="flex justify-between gap-4 px-4 py-3 odd:bg-mist">
                <dt className="font-bold text-ink-soft">{fact.name}</dt>
                <dd className="text-right font-extrabold whitespace-nowrap">{fact.value}</dd>
              </div>
            ))}
          </dl>

          {state === "available" && <p className="font-bold">{cart("checkoutSoon")}</p>}

          {description && (
            <section className="border-t-2 border-ink pt-6">
              <h2 className="display mb-3 text-3xl">{t("about")}</h2>
              <p className="leading-relaxed font-medium whitespace-pre-line text-ink-soft">{description}</p>
            </section>
          )}
        </div>
      </div>

      <section className="bg-mist py-14">
        <div className="wrap">
          <SectionHead title={t("possible")} kana="なにがでるかな" className="mb-4" />
          <p className="mb-8 max-w-xl font-bold">{possibleItems.length > 0 ? t("possibleText") : t("possibleEmpty")}</p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-6">
            {possibleItems.map((item) => (
              <li key={item.productId}>
                <TransitionLink
                  href={`/product/${item.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-cel border-2 border-ink bg-paper"
                >
                  <span className={cn(`tint-${box.accent} tint-field relative aspect-square overflow-hidden`)}>
                    {item.imageUrl && (
                      <StoreImage
                        src={item.imageUrl}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 200px, (min-width: 640px) 25vw, 50vw"
                        className="object-contain p-3 transition-transform duration-500 ease-pop group-hover:scale-108"
                      />
                    )}
                  </span>
                  <span className="border-t-2 border-ink p-3 text-sm leading-snug font-extrabold">{item.name}</span>
                </TransitionLink>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
