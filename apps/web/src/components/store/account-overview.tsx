"use client";

import {
  ArrowRight2,
  Box1,
  Heart,
  LogoutCurve,
  Medal,
  NotificationBing,
  ShoppingBag,
  Ticket,
  TicketDiscount,
  type Icon,
} from "iconsax-reactjs";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { AccountGate } from "@/components/store/account-gate";
import { syncFavourites, useFavourites } from "@/components/store/favourites-store";
import { signOut } from "@/components/store/session-store";
import { PanelAlert } from "@/components/store/status-panel";
import { TransitionLink } from "@/components/store/transition-link";
import { useRouter } from "@/i18n/navigation";
import type { User } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const entries: { key: "favourites" | "boxes" | "activity" | "notifications"; href: string; icon: Icon; tone: string; label: string }[] = [
  { key: "favourites", href: "/favourites", icon: Heart, tone: "bg-sakura", label: "お気に入り" },
  { key: "boxes", href: "/account/mystery-boxes", icon: Box1, tone: "bg-sun", label: "マイボックス" },
  { key: "activity", href: "/account/activity", icon: Ticket, tone: "bg-mint", label: "マイページ" },
  { key: "notifications", href: "/notifications", icon: NotificationBing, tone: "bg-mist-deep", label: "おしらせ" },
];

const upcoming: { key: "bonus" | "orders" | "promos"; href: string; icon: Icon; label: string }[] = [
  { key: "bonus", href: "/notifications", icon: Medal, label: "おしらせ" },
  { key: "orders", href: "/catalog", icon: ShoppingBag, label: "カタログ" },
  { key: "promos", href: "/activity", icon: TicketDiscount, label: "イベント" },
];

function Greeting({ user }: { user: User }) {
  const t = useTranslations("account");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function leave() {
    setBusy(true);
    setFailed(false);
    try {
      await signOut();
      void syncFavourites();
      router.refresh();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <section className="cel flex flex-wrap items-center justify-between gap-4 bg-paper p-5 sm:p-6">
      <div className="min-w-0">
        <h2 className="text-2xl font-extrabold break-words">{user.name || user.phone}</h2>
        {user.name ? (
          <p className="font-medium text-ink-soft">{user.phone}</p>
        ) : (
          <TransitionLink
            href="/account/profile"
            transitionLabel="マイページ"
            className="inline-flex min-h-11 items-center font-extrabold underline"
          >
            {t("addName")}
          </TransitionLink>
        )}
      </div>
      <button type="button" onClick={leave} disabled={busy} className="chip min-h-11 cursor-pointer">
        <LogoutCurve size={20} />
        {busy ? t("wait") : t("signOut")}
      </button>
      {failed && (
        <div className="w-full">
          <PanelAlert>{t("failed")}</PanelAlert>
        </div>
      )}
    </section>
  );
}

function Entries() {
  const t = useTranslations("account");
  const favourites = useFavourites().length;
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {entries.map(({ key, href, icon: EntryIcon, tone, label }) => (
        <li key={key}>
          <TransitionLink
            href={href}
            transitionLabel={label}
            className="flex h-full items-center gap-4 rounded-cel border-2 border-ink bg-paper p-4 transition-[box-shadow,transform] duration-200 ease-pop hover:-translate-y-0.5 hover:shadow-cel"
          >
            <span className={cn("grid size-12 shrink-0 place-items-center rounded-full border-2 border-ink", tone)}>
              <EntryIcon size={24} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-extrabold">{t(`entries.${key}`)}</span>
              <span className="block text-sm font-medium text-ink-soft">
                {key === "favourites" && favourites > 0
                  ? t("favouritesCount", { count: favourites })
                  : t(`entries.${key}Text`)}
              </span>
            </span>
            <ArrowRight2 size={20} className="shrink-0" />
          </TransitionLink>
        </li>
      ))}
    </ul>
  );
}

function Upcoming() {
  const t = useTranslations("account");
  return (
    <ul className="grid gap-6 lg:grid-cols-3">
      {upcoming.map(({ key, href, icon: SectionIcon, label }) => (
        <li key={key} className="flex flex-col items-start gap-3 rounded-cel bg-mist p-5 sm:p-6">
          <span className="flex w-full items-center justify-between gap-3">
            <SectionIcon size={32} variant="Bold" />
            <span className="rounded-full border-2 border-ink bg-paper px-3 py-0.5 text-xs font-extrabold">
              {t("soon")}
            </span>
          </span>
          <h2 className="display text-4xl">{t(`upcoming.${key}`)}</h2>
          <p className="font-medium">{t(`upcoming.${key}Text`)}</p>
          <TransitionLink href={href} transitionLabel={label} className="chip mt-auto min-h-11">
            {t(`upcoming.${key}Action`)}
          </TransitionLink>
        </li>
      ))}
    </ul>
  );
}

export function AccountOverview() {
  return (
    <AccountGate>
      {(user) => (
        <div className="space-y-8">
          <Greeting user={user} />
          <Entries />
          <Upcoming />
        </div>
      )}
    </AccountGate>
  );
}
