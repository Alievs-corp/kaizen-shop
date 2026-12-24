"use client";

import { Bag2, Category, Home2, ProfileCircle, Ticket, type Icon } from "iconsax-reactjs";
import { useTranslations } from "next-intl";

import { CartBadge } from "@/components/store/cart-badge";
import { TransitionLink } from "@/components/store/transition-link";
import { usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const tabs: { href: string; key: "home" | "catalog" | "activity" | "cart" | "account"; icon: Icon; label: string }[] = [
  { href: "/", key: "home", icon: Home2, label: "ホーム" },
  { href: "/catalog", key: "catalog", icon: Category, label: "カタログ" },
  { href: "/activity", key: "activity", icon: Ticket, label: "イベント" },
  { href: "/cart", key: "cart", icon: Bag2, label: "カート" },
  { href: "/account", key: "account", icon: ProfileCircle, label: "マイページ" },
];

export function BottomTabs() {
  const t = useTranslations("nav");
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-ink bg-paper pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {tabs.map(({ href, key, icon: TabIcon, label }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={href}>
              <TransitionLink
                href={href}
                transitionLabel={label}
                aria-current={active ? "page" : undefined}
                className="flex h-16 flex-col items-center justify-center gap-1"
              >
                <span
                  data-cart-target={key === "cart" ? true : undefined}
                  className={cn(
                    "relative grid h-8 w-12 place-items-center rounded-full border-2 transition-all duration-300 ease-pop",
                    active ? "-translate-y-0.5 border-ink bg-sun" : "border-transparent",
                  )}
                >
                  <TabIcon size={22} variant={active ? "Bold" : "Linear"} />
                  {key === "cart" && <CartBadge />}
                </span>
                <span className={cn("text-[0.6875rem] leading-none font-bold", !active && "text-ink-soft")}>
                  {t(key)}
                </span>
              </TransitionLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
