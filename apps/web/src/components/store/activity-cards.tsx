import { Calendar, Gift, Location, Profile2User, Star1 } from "iconsax-reactjs";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { ActivityArt } from "@/components/store/activity-art";
import { ActivityBadge, phaseTone, questTone, stageTone } from "@/components/store/activity-badge";
import { TransitionLink } from "@/components/store/transition-link";
import { useMoments } from "@/components/store/use-moments";
import { eventStage } from "@/lib/activity";
import type { ActivityEvent, Giveaway, NewsPost, Quest } from "@/lib/api/types";
import { formatAmount } from "@/lib/money";

type Heading = "h2" | "h3";

const sizes = "(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw";

function CardFrame({
  href,
  label,
  heading: Title,
  title,
  art,
  overline,
  children,
}: {
  href: string;
  label: string;
  heading: Heading;
  title: string;
  art: ReactNode;
  overline: string;
  children: ReactNode;
}) {
  return (
    <TransitionLink
      href={href}
      transitionLabel={label}
      className="group flex h-full flex-col overflow-hidden rounded-cel border-2 border-ink bg-paper text-ink transition-[box-shadow,transform] duration-200 ease-pop hover:-translate-y-1 hover:shadow-cel-lg"
    >
      {art}
      <div className="flex min-w-0 flex-1 flex-col gap-2 border-t-2 border-ink p-4 sm:p-5">
        <p className="text-sm font-bold text-ink-soft">{overline}</p>
        <Title className="line-clamp-3 text-lg leading-snug font-extrabold break-words">{title}</Title>
        {children}
      </div>
    </TransitionLink>
  );
}

export function EventCard({ event, heading = "h3" }: { event: ActivityEvent; heading?: Heading }) {
  const t = useTranslations("activity");
  const { range, sticker } = useMoments();
  const stage = eventStage(event);
  const start = sticker(event.startsAt);

  return (
    <CardFrame
      href={`/activity/events/${event.slug}`}
      label="イベント"
      heading={heading}
      title={event.title}
      overline={t(`eventKind.${event.kind}`)}
      art={
        <ActivityArt kind={event.kind} accent={event.accent} imageUrl={event.imageUrl} sizes={sizes} className="aspect-16/10">
          <span
            aria-hidden
            className="absolute top-3 left-3 flex min-w-16 -rotate-3 flex-col items-center rounded-cel border-2 border-ink bg-paper px-3 pt-2 pb-1.5 text-ink shadow-cel-sm"
          >
            <span className="display text-4xl">{start.day}</span>
            <span className="text-xs font-extrabold">{start.month}</span>
          </span>
          <span className="absolute top-3 right-3">
            <ActivityBadge tone={stageTone[stage]}>{t(`stage.${stage}`)}</ActivityBadge>
          </span>
        </ActivityArt>
      }
    >
      <ul className="mt-auto space-y-1.5 pt-2 text-sm font-bold">
        <li className="flex gap-2">
          <Calendar size={18} className="shrink-0" />
          {range(event.startsAt, event.endsAt)}
        </li>
        <li className="flex min-w-0 gap-2">
          <Location size={18} className="shrink-0" />
          <span className="min-w-0 break-words">{event.place}</span>
        </li>
        {stage === "open" && event.remaining !== null && (
          <li className="flex gap-2">
            <Profile2User size={18} className="shrink-0" />
            {t("placesLeft", { count: event.remaining })}
          </li>
        )}
      </ul>
    </CardFrame>
  );
}

export function GiveawayCard({ giveaway, heading = "h3" }: { giveaway: Giveaway; heading?: Heading }) {
  const t = useTranslations("activity");
  const { moment } = useMoments();
  const { phase } = giveaway;

  return (
    <CardFrame
      href={`/activity/giveaways/${giveaway.slug}`}
      label="プレゼント"
      heading={heading}
      title={giveaway.title}
      overline={t(`giveawayKind.${giveaway.kind}`)}
      art={
        <ActivityArt
          kind={giveaway.kind}
          accent={giveaway.accent}
          imageUrl={giveaway.imageUrl}
          sizes={sizes}
          className="aspect-16/10"
        >
          <span className="absolute top-3 right-3">
            <ActivityBadge tone={phaseTone[phase]}>{t(`phase.${phase}`)}</ActivityBadge>
          </span>
        </ActivityArt>
      }
    >
      <ul className="mt-auto space-y-1.5 pt-2 text-sm font-bold">
        <li className="flex min-w-0 gap-2">
          <Gift size={18} className="shrink-0" />
          <span className="min-w-0 break-words">{giveaway.prize}</span>
        </li>
        {(phase === "UPCOMING" || phase === "OPEN") && (
          <li className="flex gap-2">
            <Calendar size={18} className="shrink-0" />
            {phase === "UPCOMING"
              ? t("opensAt", { moment: moment(giveaway.opensAt) })
              : t("closesAt", { moment: moment(giveaway.closesAt) })}
          </li>
        )}
      </ul>
    </CardFrame>
  );
}

export function QuestCard({ quest, heading = "h3" }: { quest: Quest; heading?: Heading }) {
  const t = useTranslations("activity");
  const { moment } = useMoments();
  const { phase } = quest;

  return (
    <CardFrame
      href={`/activity/quests/${quest.slug}`}
      label="クエスト"
      heading={heading}
      title={quest.title}
      overline={t("quests.kind")}
      art={
        <ActivityArt kind="QUEST" accent={quest.accent} imageUrl={quest.imageUrl} sizes={sizes} className="aspect-16/10">
          <span className="absolute top-3 right-3">
            <ActivityBadge tone={questTone[phase]}>{t(`questPhase.${phase}`)}</ActivityBadge>
          </span>
        </ActivityArt>
      }
    >
      <ul className="mt-auto space-y-1.5 pt-2 text-sm font-bold">
        <li className="flex gap-2">
          <Star1 size={18} className="shrink-0" />
          {t("quests.reward", { amount: formatAmount(quest.reward) })}
        </li>
        {(phase === "UPCOMING" || phase === "OPEN") && (
          <li className="flex gap-2">
            <Calendar size={18} className="shrink-0" />
            {phase === "UPCOMING"
              ? t("opensAt", { moment: moment(quest.opensAt) })
              : t("closesAt", { moment: moment(quest.closesAt) })}
          </li>
        )}
      </ul>
    </CardFrame>
  );
}

export function NewsCard({ post, heading = "h3" }: { post: NewsPost; heading?: Heading }) {
  const { day } = useMoments();
  return (
    <CardFrame
      href={`/activity/news/${post.slug}`}
      label="ニュース"
      heading={heading}
      title={post.title}
      overline={day(post.publishedAt)}
      art={
        <ActivityArt kind="NEWS" accent={post.accent} imageUrl={post.imageUrl} sizes={sizes} className="aspect-16/10" />
      }
    >
      {post.summary && <p className="line-clamp-3 font-medium break-words text-ink-soft">{post.summary}</p>}
    </CardFrame>
  );
}
