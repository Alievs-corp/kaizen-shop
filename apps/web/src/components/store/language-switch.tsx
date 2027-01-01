"use client";

import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Suspense } from "react";

import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/utils";

function Options() {
  const locale = useLocale();
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const href = search ? `${pathname}?${search}` : pathname;

  return routing.locales.map((option) => (
    <Link
      key={option}
      href={href}
      locale={option}
      aria-current={option === locale ? "true" : undefined}
      className={cn(
        "grid h-8 min-w-9 place-items-center rounded-full px-1.5 max-[24rem]:min-w-7 max-[24rem]:px-1 text-xs font-extrabold uppercase",
        option === locale ? "bg-ink text-paper" : "hover:bg-mist",
      )}
    >
      {option}
    </Link>
  ));
}

export function LanguageSwitch() {
  const t = useTranslations("nav");
  return (
    <div role="group" aria-label={t("language")} className="flex items-center rounded-full border-2 border-ink p-0.5">
      <Suspense>
        <Options />
      </Suspense>
    </div>
  );
}
