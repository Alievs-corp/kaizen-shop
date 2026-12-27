"use client";

import { useTranslations } from "next-intl";

import { AccountGate, useOwn } from "@/components/store/account-gate";
import { BonusHistory } from "@/components/store/bonus-history";
import { setCartOffers } from "@/components/store/cart-store";
import { ReferralPanel } from "@/components/store/referral-panel";
import { PanelAlert, PanelSkeleton, StatusPanel } from "@/components/store/status-panel";
import { TransitionLink } from "@/components/store/transition-link";
import { rankNames } from "@/lib/account";
import type { BonusStanding, LoyaltyProgramme, PersonalOffer } from "@/lib/api/types";
import { formatDateTime } from "@/lib/dates";
import { discountText, rankProgress, reachableRanks } from "@/lib/loyalty";
import { comparePrices, formatAmount, formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";

function isPositive(amount: string): boolean {
  return comparePrices(amount, "0") > 0;
}

function RankMeter({ standing, programme }: { standing: BonusStanding; programme: LoyaltyProgramme }) {
  const t = useTranslations("bonuses");
  const progress = rankProgress(standing, programme.ranks);
  return (
    <div
      role="progressbar"
      aria-label={t("progress")}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progress}
      className="border-ink bg-paper h-6 overflow-hidden rounded-full border-2"
    >
      <div className="bg-sun h-full origin-left" style={{ transform: `scaleX(${progress / 100})` }} />
    </div>
  );
}

function StandingPanel() {
  const t = useTranslations("bonuses");
  const account = useTranslations("account");
  const { data: standing, loading, reload } = useOwn<BonusStanding>("/me/bonuses");
  const { data: programme } = useOwn<LoyaltyProgramme>("/loyalty");

  if (loading) return <PanelSkeleton label={account("loading")} />;

  if (!standing) {
    return (
      <StatusPanel title={t("balance")} tone="bg-paper">
        <PanelAlert>{account("bonusFailed")}</PanelAlert>
        <button type="button" onClick={reload} className="btn btn-sun">
          {account("retry")}
        </button>
      </StatusPanel>
    );
  }

  const { active, balance, rank, nextRank, toNextRank, earnPercent } = standing;
  return (
    <section className="cel tint-cobalt tint-field space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="display text-4xl">{t("balance")}</h2>
        <span
          translate="no"
          className="border-ink bg-sun text-ink rounded-full border-2 px-4 py-1 text-sm font-extrabold"
        >
          {rankNames[rank]}
        </span>
      </div>
      <p className="display text-sun text-7xl break-words sm:text-8xl">{formatAmount(balance)}</p>
      {comparePrices(balance, "0") < 0 && <p className="font-bold">{t("debt")}</p>}
      {active ? (
        <>
          {programme && nextRank && <RankMeter standing={standing} programme={programme} />}
          {nextRank && toNextRank && (
            <p className="font-bold">
              {account("nextRank", {
                rank: rankNames[nextRank],
                amount: formatPrice(toNextRank).replaceAll(" ", "\u00a0"),
              })}
            </p>
          )}
          <ul className="list-inside list-disc space-y-1 font-medium">
            {isPositive(earnPercent) && <li>{t("earn", { percent: formatAmount(earnPercent) })}</li>}
            {programme && isPositive(programme.maxSpendPercent) && (
              <li>{t("spend", { percent: formatAmount(programme.maxSpendPercent) })}</li>
            )}
            {programme && isPositive(programme.minSpendTotal) && (
              <li>{t("minimum", { amount: formatPrice(programme.minSpendTotal) })}</li>
            )}
          </ul>
        </>
      ) : (
        <p className="font-bold">{t("closed")}</p>
      )}
      {active && programme && (
        <ol className="grid gap-2 sm:grid-cols-2">
          {reachableRanks(programme).map((step) => (
            <li
              key={step.rank}
              aria-current={step.rank === rank ? "step" : undefined}
              className={cn(
                "rounded-cel border-ink text-ink border-2 px-4 py-3",
                step.rank === rank ? "bg-sun" : "bg-paper",
              )}
            >
              <p translate="no" className="font-extrabold">
                {rankNames[step.rank]}
              </p>
              <p className="text-sm font-medium">{t("rankFrom", { amount: formatPrice(step.threshold) })}</p>
              {isPositive(step.extraPercent) && (
                <p className="text-sm font-medium">
                  {t("rankExtra", { percent: formatAmount(step.extraPercent) })}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Offer({ offer }: { offer: PersonalOffer }) {
  const t = useTranslations("bonuses");
  const terms = [
    isPositive(offer.minTotal) ? t("offerMinimum", { amount: formatPrice(offer.minTotal) }) : null,
    offer.maxDiscount ? t("offerMaximum", { amount: formatPrice(offer.maxDiscount) }) : null,
    offer.withCampaigns ? null : t("offerRegularOnly"),
    offer.endsAt ? t("offerEnds", { date: formatDateTime(offer.endsAt) }) : null,
  ].filter((term) => term !== null);
  return (
    <li className="rounded-cel border-ink space-y-3 border-2 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="display text-4xl">{discountText(offer)}</p>
        <p translate="no" className="bg-mist rounded-full px-4 py-1.5 font-extrabold break-all select-all">
          {offer.code}
        </p>
      </div>
      {terms.length > 0 && (
        <ul className="text-ink-soft list-inside list-disc text-sm font-medium">
          {terms.map((term) => (
            <li key={term}>{term}</li>
          ))}
        </ul>
      )}
      <TransitionLink
        href="/cart"
        transitionLabel="カート"
        onClick={() => setCartOffers({ promoCode: offer.code })}
        aria-label={t("offerUseNamed", { code: offer.code })}
        className="chip min-h-11"
      >
        {t("offerUse")}
      </TransitionLink>
    </li>
  );
}

function OffersPanel() {
  const t = useTranslations("bonuses");
  const account = useTranslations("account");
  const { data, loading, reload } = useOwn<PersonalOffer[]>("/me/offers");

  if (loading) return <PanelSkeleton label={account("loading")} />;

  return (
    <StatusPanel title={t("offers")} tone="bg-paper">
      {!data && (
        <>
          <PanelAlert>{t("offersFailed")}</PanelAlert>
          <button type="button" onClick={reload} className="btn btn-sun">
            {account("retry")}
          </button>
        </>
      )}
      {data?.length === 0 && <p className="font-medium">{t("offersEmpty")}</p>}
      {data && data.length > 0 && (
        <ul className="space-y-3">
          {data.map((offer) => (
            <Offer key={offer.code} offer={offer} />
          ))}
        </ul>
      )}
    </StatusPanel>
  );
}

export function AccountBonuses() {
  return (
    <AccountGate>
      {() => (
        <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
          <div className="min-w-0 space-y-8">
            <StandingPanel />
            <BonusHistory />
          </div>
          <div className="min-w-0 space-y-8">
            <OffersPanel />
            <ReferralPanel />
          </div>
        </div>
      )}
    </AccountGate>
  );
}
