"use client";

import { useTranslations } from "next-intl";

import { primaryNav } from "@/components/store/nav";
import { TransitionLink } from "@/components/store/transition-link";
import { usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export function DesktopNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();

  return (
    <nav className="hidden items-center gap-1 lg:flex">
      {primaryNav.map((item) => {
        const active = pathname.startsWith(item.href);
        return (
          <TransitionLink
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative rounded-full px-3.5 py-2 text-sm font-bold whitespace-nowrap transition-colors",
              active ? "bg-ink text-paper" : "hover:bg-mist",
            )}
          >
            {t(item.key)}
            {!active && (
              <span className="absolute inset-x-4 bottom-1 h-0.5 origin-left scale-x-0 rounded-full bg-sakura transition-transform duration-300 ease-out-soft group-hover:scale-x-100" />
            )}
          </TransitionLink>
        );
      })}
    </nav>
  );
}
