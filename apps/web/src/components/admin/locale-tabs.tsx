"use client";

import type { ReactNode } from "react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export const contentLocales = ["az", "ru", "en"] as const;

export type ContentLocale = (typeof contentLocales)[number];

export const contentLocaleLabels: Record<ContentLocale, string> = {
  az: "Azərbaycanca",
  ru: "Rusca",
  en: "İngiliscə",
};

export function LocaleTabs({
  value,
  onValueChange,
  invalid,
  children,
}: {
  value: ContentLocale;
  onValueChange: (value: ContentLocale) => void;
  invalid?: Partial<Record<ContentLocale, boolean>>;
  children: (locale: ContentLocale) => ReactNode;
}) {
  return (
    <Tabs value={value} onValueChange={(next) => onValueChange(next as ContentLocale)}>
      <TabsList aria-label="Məzmun dili">
        {contentLocales.map((locale) => (
          <TabsTrigger
            key={locale}
            value={locale}
            title={contentLocaleLabels[locale]}
            className={cn(invalid?.[locale] && "border-destructive text-destructive data-active:text-destructive")}
          >
            <span lang="en">{locale.toUpperCase()}</span>
          </TabsTrigger>
        ))}
      </TabsList>
      {contentLocales.map((locale) => (
        <TabsContent key={locale} value={locale}>
          {children(locale)}
        </TabsContent>
      ))}
    </Tabs>
  );
}
