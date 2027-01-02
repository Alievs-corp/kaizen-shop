"use client";

import {
  ArrowRight2,
  Box1,
  Gift,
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

import { AccountGate, useOwn } from "@/components/store/account-gate";
import { syncFavourites, useFavourites } from "@/components/store/favourites-store";
import { signOut } from "@/components/store/session-store";
import { PanelAlert, PanelSkeleton } from "@/components/store/status-panel";
import { TransitionLink } from "@/components/store/transition-link";
import { useRouter } from "@/i18n/navigation";
import { hasBonuses, rankNames } from "@/lib/account";
import type { BonusStanding, User } from "@/lib/api/types";
import { formatAmount, formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";

const entries: { key: "orders" | "certificates" | "favourites" | "boxes" | "activity" | "notifications"; href: string; icon: Icon; tone: string; label: string }[] = [
  { key: "orders", href: "/account/orders", icon: ShoppingBag, tone: "bg-sun", label: "マイページ" },
  { key: "certificates", href: "/account/certificates", icon: Gift, tone: "bg-sakura", label: "マイページ" },
  { key: "favourites", href: "/favourites", icon: Heart, tone: "bg-sakura", label: "お気に入り" },
  { key: "boxes", href: "/account/mystery-boxes", icon: Box1, tone: "bg-cobalt text-paper", label: "マイボックス" },
  { key: "activity", href: "/account/activity", icon: Ticket, tone: "bg-mint", label: "マイページ" },
  { key: "notifications", href: "/notifications", icon: NotificationBing, tone: "bg-mist-deep", label: "おしらせ" },
];

type UpcomingSection = { key: "bonus" | "promos"; href: string; icon: Icon; label: string };

const bonusSection: UpcomingSection = { key: "bonus", href: "/notifications", icon: Medal, label: "おしらせ" };

const upcoming: UpcomingSection[] = [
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
        <h2 className="text-2xl font-extrabold break-words">{user.name || user.email || user.phone}</h2>
        {user.name ? (
          <p className="font-medium text-ink-soft">{user.email ?? user.phone}</p>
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

function UpcomingCard({ section }: { section: UpcomingSection }) {
  const t = useTranslations("account");
  const { key, href, icon: SectionIcon, label } = section;
  return (
    <li className="flex flex-col items-start gap-3 rounded-cel bg-mist p-5 sm:p-6">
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
  );
}

function BonusCard() {
  const t = useTranslations("account");
  const { data, loading, reload } = useOwn<BonusStanding>("/me/bonuses");

  if (loading) {
    return (
      <li>
        <PanelSkeleton label={t("loading")} />
      </li>
    );
  }

  if (data && !hasBonuses(data)) return <UpcomingCard section={bonusSection} />;

  return (
    <li className="flex flex-col items-start gap-3 rounded-cel border-2 border-ink bg-paper p-5 sm:p-6">
      <span className="flex w-full items-center justify-between gap-3">
        <Medal size={32} variant="Bold" />
        {data && (
          <span translate="no" className="rounded-full border-2 border-ink bg-sun px-3 py-0.5 text-xs font-extrabold">
            {rankNames[data.rank]}
          </span>
        )}
      </span>
      <h2 className="display text-4xl">{t("upcoming.bonus")}</h2>
      {data ? (
        <>
          <p className="text-2xl font-extrabold">{t("bonusBalance", { amount: formatAmount(data.balance) })}</p>
          {data.nextRank && data.toNextRank && (
            <p className="font-medium">
              {t("nextRank", { rank: rankNames[data.nextRank], amount: formatPrice(data.toNextRank).replaceAll(" ", "\u00a0") })}
            </p>
          )}
          <TransitionLink href="/account/bonuses" transitionLabel="マイページ" className="chip mt-auto min-h-11">
            {t("bonusOpen")}
          </TransitionLink>
        </>
      ) : (
        <>
          <PanelAlert>{t("bonusFailed")}</PanelAlert>
          <button type="button" onClick={reload} className="chip mt-auto min-h-11 cursor-pointer">
            {t("retry")}
          </button>
        </>
      )}
    </li>
  );
}

function Sections() {
  return (
    <ul className="grid gap-6 lg:grid-cols-2">
      <BonusCard />
      {upcoming.map((section) => (
        <UpcomingCard key={section.key} section={section} />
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
          <Sections />
        </div>
      )}
    </AccountGate>
  );
}
