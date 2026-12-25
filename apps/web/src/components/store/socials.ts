import { Instagram, Music, Send2, Whatsapp, Youtube, type Icon } from "iconsax-reactjs";

import type { StoreSettings } from "@/lib/api/types";

export function socialLinks(settings: StoreSettings): { href: string; label: string; icon: Icon }[] {
  return [
    { href: settings.instagramUrl, label: "Instagram", icon: Instagram },
    { href: settings.tiktokUrl, label: "TikTok", icon: Music },
    { href: settings.youtubeUrl, label: "YouTube", icon: Youtube },
    { href: settings.telegramUrl, label: "Telegram", icon: Send2 },
    { href: settings.whatsappUrl, label: "WhatsApp", icon: Whatsapp },
  ].filter((social) => social.href);
}
