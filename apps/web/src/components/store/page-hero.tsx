import type { ReactNode } from "react";

import { SpeedLines } from "@/components/store/speed-lines";
import type { Accent } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const lineTone: Record<Accent, string> = {
  cobalt: "text-cobalt-deep",
  sakura: "text-sakura-deep",
  sun: "text-sun-deep",
  mint: "text-mint-deep",
};

export function PageHero({
  title,
  titleLang,
  text,
  kana,
  accent,
  children,
}: {
  title: string;
  titleLang?: "en";
  text: string;
  kana: string;
  accent: Accent;
  children?: ReactNode;
}) {
  return (
    <section className={cn(`tint-${accent} tint-field relative overflow-hidden border-b-2 border-ink`)}>
      <SpeedLines className={cn("absolute inset-0 h-full w-full", lineTone[accent])} />
      <div className="wrap relative py-10 sm:py-14">
        <p aria-hidden className="rise sfx mb-3 text-lg">
          {kana}
        </p>
        <h1
          lang={titleLang}
          className="rise display text-6xl sm:text-8xl"
          style={{ ["--rise-delay" as string]: "90ms" }}
        >
          {title}
        </h1>
        <p className="rise mt-4 max-w-xl text-lg font-bold" style={{ ["--rise-delay" as string]: "180ms" }}>
          {text}
        </p>
        {children}
      </div>
    </section>
  );
}
