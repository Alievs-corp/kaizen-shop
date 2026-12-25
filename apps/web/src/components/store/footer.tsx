import { Call, Instagram, Location, Music, Send2, Sms, Whatsapp, Youtube } from "iconsax-reactjs";
import { getLocale, getTranslations } from "next-intl/server";

import { Logo } from "@/components/store/logo";
import { primaryNav } from "@/components/store/nav";
import { TransitionLink } from "@/components/store/transition-link";
import { getSettings } from "@/lib/api/store";

export async function Footer() {
  const [t, nav, locale] = await Promise.all([
    getTranslations("footer"),
    getTranslations("nav"),
    getLocale(),
  ]);
  const settings = await getSettings(locale);
  const socials = [
    { href: settings.instagramUrl, label: "Instagram", icon: Instagram },
    { href: settings.tiktokUrl, label: "TikTok", icon: Music },
    { href: settings.youtubeUrl, label: "YouTube", icon: Youtube },
    { href: settings.telegramUrl, label: "Telegram", icon: Send2 },
    { href: settings.whatsappUrl, label: "WhatsApp", icon: Whatsapp },
  ].filter((social) => social.href);

  return (
    <footer className="relative overflow-hidden bg-ink pb-24 text-paper lg:pb-0">
      <div aria-hidden className="halftone absolute right-0 bottom-0 h-1/3 w-1/4 text-cobalt-deep" />
      <div className="wrap relative grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-5">
          <Logo tone="paper" className="text-6xl" />
          <p className="max-w-xs text-mist-deep">{t("tagline")}</p>
          <div className="flex flex-wrap gap-3">
            {socials.map(({ href, label, icon: SocialIcon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="grid size-12 place-items-center rounded-full border-2 border-paper transition-transform duration-200 ease-pop hover:-translate-y-1 hover:-rotate-6 hover:bg-sakura hover:text-ink"
              >
                <SocialIcon size={22} />
              </a>
            ))}
          </div>
        </div>
        <div>
          <h2 className="display mb-4 text-3xl text-sun">{t("shop")}</h2>
          <ul className="space-y-2.5">
            {primaryNav.map((item) => (
              <li key={item.href}>
                <TransitionLink href={item.href} className="font-bold hover:text-sun">
                  {nav(item.key)}
                </TransitionLink>
              </li>
            ))}
            <li>
              <TransitionLink href="/favourites" className="font-bold hover:text-sun">
                {nav("favourites")}
              </TransitionLink>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="display mb-4 text-3xl text-sun">{t("contact")}</h2>
          <ul className="space-y-3">
            {settings.phone && (
              <li>
                <a href={`tel:${settings.phone}`} className="flex items-center gap-3 hover:text-sun">
                  <Call size={20} />
                  {settings.phone}
                </a>
              </li>
            )}
            {settings.email && (
              <li>
                <a href={`mailto:${settings.email}`} className="flex items-center gap-3 hover:text-sun">
                  <Sms size={20} />
                  {settings.email}
                </a>
              </li>
            )}
            {settings.address && (
              <li className="flex items-start gap-3">
                <Location size={20} className="mt-0.5 shrink-0" />
                {settings.address}
              </li>
            )}
            <li>
              <TransitionLink href="/branches" className="flex items-center gap-3 hover:text-sun">
                <Location size={20} />
                {nav("branches")}
              </TransitionLink>
            </li>
          </ul>
        </div>
      </div>
      <div className="wrap relative border-t border-ink-soft py-6 text-sm text-mist-deep">
        © {new Date().getFullYear()} Kaizen Shop. {t("rights")}
      </div>
    </footer>
  );
}
