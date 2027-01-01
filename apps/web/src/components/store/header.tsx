import { Bag2, ProfileCircle, SearchNormal1 } from "iconsax-reactjs";
import { getTranslations } from "next-intl/server";

import { CartBadge } from "@/components/store/cart-badge";
import { DesktopNav } from "@/components/store/desktop-nav";
import { LanguageSwitch } from "@/components/store/language-switch";
import { Logo } from "@/components/store/logo";
import { TransitionLink } from "@/components/store/transition-link";
import { ThemeToggle } from "@/components/theme/theme-toggle";

const iconButton =
  "relative grid size-11 place-items-center rounded-full border-2 border-ink bg-paper transition-transform duration-200 ease-pop hover:-translate-y-0.5 hover:bg-sun";

export async function Header() {
  const t = await getTranslations("nav");

  return (
    <header className="sticky top-0 z-40 border-b-2 border-ink bg-paper">
      <div className="wrap flex h-16 items-center gap-3 max-[24rem]:gap-2 max-[22rem]:gap-1 lg:h-20 lg:gap-4 xl:gap-6">
        <TransitionLink href="/" className="shrink-0 text-4xl max-[22rem]:text-3xl lg:text-5xl" transitionLabel="ホーム">
          <Logo />
        </TransitionLink>
        <DesktopNav />
        <div className="ml-auto flex items-center gap-2 max-[24rem]:gap-1 lg:gap-1.5 xl:gap-2">
          <TransitionLink href="/catalog?focus=search" className={iconButton} aria-label={t("search")}>
            <SearchNormal1 size={20} />
          </TransitionLink>
          <ThemeToggle label={t("darkTheme")} className={`${iconButton} cursor-pointer`} />
          <LanguageSwitch />
          <TransitionLink href="/account" className={`${iconButton} max-lg:hidden`} aria-label={t("account")}>
            <ProfileCircle size={22} />
          </TransitionLink>
          <TransitionLink
            href="/cart"
            className={`${iconButton} max-lg:hidden`}
            aria-label={t("cart")}
            data-cart-target
          >
            <Bag2 size={22} />
            <CartBadge />
          </TransitionLink>
        </div>
      </div>
    </header>
  );
}
