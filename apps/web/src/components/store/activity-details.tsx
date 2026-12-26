import { ArrowLeft } from "iconsax-reactjs";
import { useTranslations } from "next-intl";

import { ActivityFacts } from "@/components/store/activity-facts";
import { TransitionLink } from "@/components/store/transition-link";
import { useMoments } from "@/components/store/use-moments";
import type { EventStage } from "@/lib/activity";
import type { ActivityEvent, Giveaway, Quest } from "@/lib/api/types";
import { formatAmount } from "@/lib/money";

export function BackChip({
  href,
  label,
  lang,
  children,
}: {
  href: string;
  label: string;
  lang?: "en";
  children: string;
}) {
  return (
    <TransitionLink href={href} transitionLabel={label} lang={lang} className="chip min-h-11">
      <ArrowLeft size={18} />
      {children}
    </TransitionLink>
  );
}

export function EventFacts({ event, stage }: { event: ActivityEvent; stage: EventStage }) {
  const t = useTranslations("activity.facts");
  const { range, moment, zone } = useMoments();
  const upcoming = stage === "open" || stage === "full";
  const places =
    event.capacity === null || event.remaining === null
      ? t("placesUnlimited")
      : t("placesOf", { remaining: String(event.remaining), capacity: String(event.capacity) });

  return (
    <ActivityFacts
      facts={[
        {
          label: t("when"),
          value: (
            <>
              {range(event.startsAt, event.endsAt)}
              <span className="block text-sm font-bold text-ink-soft">{zone}</span>
            </>
          ),
        },
        { label: t("where"), value: event.place },
        ...(upcoming
          ? [
              { label: t("registerUntil"), value: moment(event.registrationClosesAt) },
              { label: t("places"), value: places },
            ]
          : []),
      ]}
    />
  );
}

export function GiveawayFacts({ giveaway }: { giveaway: Giveaway }) {
  const t = useTranslations("activity.facts");
  const { moment, zone } = useMoments();
  return (
    <ActivityFacts
      facts={[
        { label: t("prize"), value: giveaway.prize },
        { label: t("winners"), value: String(giveaway.winnerCount) },
        { label: t("opens"), value: moment(giveaway.opensAt) },
        {
          label: t("closes"),
          value: (
            <>
              {moment(giveaway.closesAt)}
              <span className="block text-sm font-bold text-ink-soft">{zone}</span>
            </>
          ),
        },
        ...(giveaway.drawnAt ? [{ label: t("drawn"), value: moment(giveaway.drawnAt) }] : []),
      ]}
    />
  );
}

export function QuestFacts({ quest }: { quest: Quest }) {
  const t = useTranslations("activity.facts");
  const { moment, zone } = useMoments();
  const { maxWinners, remaining } = quest;
  return (
    <ActivityFacts
      facts={[
        {
          label: t("reward"),
          value: (
            <>
              {formatAmount(quest.reward)}
              <span className="block text-sm font-bold text-ink-soft">{t("rewardValue")}</span>
            </>
          ),
        },
        ...(maxWinners !== null && remaining !== null
          ? [{ label: t("rewardsLeft"), value: t("placesOf", { remaining: String(remaining), capacity: String(maxWinners) }) }]
          : []),
        { label: t("opens"), value: moment(quest.opensAt) },
        {
          label: t("closes"),
          value: (
            <>
              {moment(quest.closesAt)}
              <span className="block text-sm font-bold text-ink-soft">{zone}</span>
            </>
          ),
        },
      ]}
    />
  );
}

export function PublishedDay({ value }: { value: string }) {
  const { day } = useMoments();
  return <time dateTime={value}>{day(value)}</time>;
}
