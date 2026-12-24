"use client";

import { useTranslations } from "next-intl";

export default function StoreError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("errors");
  return (
    <div className="wrap flex flex-col items-center gap-4 py-24 text-center">
      <h1 className="display text-5xl sm:text-7xl">{t("errorTitle")}</h1>
      <p className="font-medium text-ink-soft">{t("errorText")}</p>
      <button type="button" onClick={reset} className="btn btn-sun">
        {t("retry")}
      </button>
    </div>
  );
}
