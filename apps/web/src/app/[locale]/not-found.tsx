import Image from "next/image";
import { useTranslations } from "next-intl";

import { TransitionLink } from "@/components/store/transition-link";

export default function NotFound() {
  const t = useTranslations("errors");
  return (
    <div className="wrap flex flex-col items-center gap-4 py-20 text-center">
      <p className="sfx text-4xl text-sakura" aria-hidden>
        ？？？
      </p>
      <Image src="/brand/mascot.webp" alt="" width={140} height={284} className="float" />
      <h1 className="display text-5xl sm:text-7xl">{t("notFoundTitle")}</h1>
      <p className="font-medium text-ink-soft">{t("notFoundText")}</p>
      <TransitionLink href="/" className="btn btn-sun">
        {t("home")}
      </TransitionLink>
    </div>
  );
}
