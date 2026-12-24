import { ArrowRight } from "iconsax-reactjs";
import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { SpeedLines } from "@/components/store/speed-lines";
import { TransitionLink } from "@/components/store/transition-link";
import type { Accent } from "@/lib/api/types";
import { cn, latinNameLang } from "@/lib/utils";

const lineTone: Record<Accent, string> = {
  cobalt: "text-cobalt-deep",
  sakura: "text-sakura-deep",
  sun: "text-sun-deep",
  mint: "text-mint-deep",
};

export function ComingSoon({
  page,
  accent,
  kana,
  children,
}: {
  page: "activity" | "mysteryBox" | "wishlist" | "account" | "branches";
  accent: Accent;
  kana: string;
  children?: ReactNode;
}) {
  const t = useTranslations("soon");

  return (
    <section className={cn(`tint-${accent} tint-field relative overflow-hidden`)}>
      <SpeedLines className={cn("absolute inset-0 h-full w-full", lineTone[accent])} />
      <div className="wrap relative grid items-end gap-6 pt-14 md:grid-cols-[1.4fr_1fr] md:pt-20">
        <div className="pb-6 md:pb-20">
          <p className="rise mb-5 inline-flex -rotate-3 items-center gap-2 rounded-full border-2 border-ink bg-paper px-4 py-1.5 text-sm font-extrabold text-ink shadow-cel-sm">
            <span className="sfx">{kana}</span>
            {t("badge")}
          </p>
          <h1
            lang={latinNameLang(t(`${page}.title`))}
            className="rise display text-6xl sm:text-9xl"
            style={{ ["--rise-delay" as string]: "90ms" }}
          >
            {t(`${page}.title`)}
          </h1>
          <p className="rise mt-5 max-w-lg text-lg font-bold" style={{ ["--rise-delay" as string]: "180ms" }}>
            {t(`${page}.text`)}
          </p>
          {children}
          <TransitionLink href="/catalog" className="btn btn-paper mt-8" transitionLabel="カタログ">
            {t("back")}
            <ArrowRight size={20} />
          </TransitionLink>
        </div>
        <Image
          src="/brand/mascot.webp"
          alt=""
          width={320}
          height={650}
          priority
          className="rise mx-auto h-72 w-auto self-end object-contain md:h-128"
        />
      </div>
    </section>
  );
}
