import { useTranslations } from "next-intl";

import { Tilt } from "@/components/motion/tilt";
import { BoxPicture } from "@/components/store/box-picture";
import { TransitionLink } from "@/components/store/transition-link";
import type { MysteryBox } from "@/lib/api/types";
import { formatPrice } from "@/lib/money";
import { boxState } from "@/lib/mystery-boxes";
import { cn } from "@/lib/utils";

export function BoxCard({ box, priority }: { box: MysteryBox; priority?: boolean }) {
  const t = useTranslations("mysteryBox");
  const state = boxState(box);

  return (
    <article className="h-full">
      <Tilt className="h-full">
        <TransitionLink
          href={`/mystery-box/${box.slug}`}
          transitionLabel="ミステリー"
          className="group flex h-full flex-col overflow-hidden rounded-cel border-2 border-ink bg-paper transition-shadow duration-200 hover:shadow-cel-lg"
        >
          <div className={cn(`tint-${box.accent} tint-field relative aspect-square overflow-hidden`)}>
            <span aria-hidden className="shade" />
            <BoxPicture
              box={box}
              priority={priority}
              sizes="(min-width: 1024px) 420px, (min-width: 640px) 50vw, 100vw"
              className={cn(
                "transition-transform duration-500 ease-pop group-hover:scale-108 group-hover:-rotate-3",
                state !== "available" && "opacity-55 grayscale",
              )}
            />
            <span aria-hidden className="shine" />
            <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5 text-xs font-extrabold uppercase">
              {state === "available" && box.seriesLimit !== null && (
                <span className="rounded-full border-2 border-ink bg-sun px-3 py-0.5 text-ink">{t("limited")}</span>
              )}
              {state !== "available" && (
                <span className="rounded-full border-2 border-ink bg-paper px-3 py-0.5 text-ink">{t(state)}</span>
              )}
            </div>
          </div>
          <div className="flex flex-1 flex-col gap-1 border-t-2 border-ink p-4">
            <p className="truncate text-sm font-bold text-ink-soft">{box.theme?.name ?? t("mixed")}</p>
            <h2 className="line-clamp-2 text-lg leading-snug font-extrabold">{box.name}</h2>
            <div className="mt-auto flex flex-wrap items-end justify-between gap-x-3 gap-y-1 pt-3">
              <p className="display text-4xl">{formatPrice(box.price)}</p>
              <p className="text-right text-sm font-bold">
                {t("items", { count: box.itemCount })}
                {box.seriesLimit !== null && box.remaining !== null && box.remaining > 0 && (
                  <span className="block text-ink-soft">
                    {t("remaining", { remaining: box.remaining, limit: box.seriesLimit })}
                  </span>
                )}
              </p>
            </div>
          </div>
        </TransitionLink>
      </Tilt>
    </article>
  );
}
