"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { ActivityBadge, resultTone, stageTone, submissionTone } from "@/components/store/activity-badge";
import { askToSignIn, useSession } from "@/components/store/session-store";
import { TransitionLink } from "@/components/store/transition-link";
import { useMoments } from "@/components/store/use-moments";
import { usePages } from "@/components/store/use-pages";
import { canCancelRegistration, eventStage } from "@/lib/activity";
import type { OwnEntry, OwnRegistration, OwnSubmission } from "@/lib/api/types";
import { formatAmount } from "@/lib/money";

const pageSize = 10;

function Row({
  href,
  label,
  title,
  badge,
  children,
}: {
  href: string | null;
  label: string;
  title: string;
  badge: ReactNode;
  children: ReactNode;
}) {
  const content = (
    <>
      <span className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <span className="min-w-0 text-lg leading-snug font-extrabold break-words">{title}</span>
        {badge}
      </span>
      <span className="mt-2 block text-sm font-bold break-words text-ink-soft">{children}</span>
    </>
  );
  if (!href) return <li className="rounded-cel border-2 border-ink bg-paper p-4">{content}</li>;
  return (
    <li>
      <TransitionLink
        href={href}
        transitionLabel={label}
        className="block rounded-cel border-2 border-ink bg-paper p-4 transition-[box-shadow,transform] duration-200 ease-pop hover:-translate-y-0.5 hover:shadow-cel"
      >
        {content}
      </TransitionLink>
    </li>
  );
}

function OwnList<Item extends { id: string }>({
  path,
  title,
  empty,
  action,
  render,
}: {
  path: string;
  title: string;
  empty: string;
  action: ReactNode;
  render: (item: Item) => ReactNode;
}) {
  const t = useTranslations("myActivity");
  const { items, hasMore, failed, busy, more, reload } = usePages<Item>(path, pageSize, null);

  return (
    <section className="min-w-0">
      <h2 className="display mb-5 text-4xl sm:text-5xl">{title}</h2>
      {items === null && !failed && (
        <div role="status" className="space-y-3">
          <span className="sr-only">{t("loading")}</span>
          <div className="h-24 animate-pulse rounded-cel bg-mist" />
          <div className="h-24 animate-pulse rounded-cel bg-mist" />
        </div>
      )}
      {items?.length === 0 && (
        <div className="space-y-4 rounded-cel bg-mist p-5">
          <p className="font-extrabold">{empty}</p>
          {action}
        </div>
      )}
      {items && items.length > 0 && <ul className="space-y-3">{items.map(render)}</ul>}
      {failed && (
        <div role="alert" className="mt-3 flex flex-wrap items-center gap-3">
          <p className="font-bold">{t("loadFailed")}</p>
          <button type="button" onClick={items ? more : reload} className="chip min-h-11 cursor-pointer">
            {t("retry")}
          </button>
        </div>
      )}
      {hasMore && !failed && (
        <button type="button" onClick={more} disabled={busy} className="chip mt-4 min-h-11 cursor-pointer">
          {busy ? t("loading") : t("more")}
        </button>
      )}
    </section>
  );
}

function OwnLists() {
  const t = useTranslations("myActivity");
  const activity = useTranslations("activity");
  const { range } = useMoments();

  return (
    <div className="grid gap-12 lg:grid-cols-3 lg:items-start lg:gap-8">
      <OwnList<OwnRegistration>
        path="me/event-registrations"
        title={t("registrations")}
        empty={t("registrationsEmpty")}
        action={
          <TransitionLink href="/activity/events" transitionLabel="イベント" className="chip min-h-11">
            {t("toEvents")}
          </TransitionLink>
        }
        render={({ id, event }) => {
          const stage = eventStage(event);
          const coming = canCancelRegistration(stage);
          return (
            <Row
              key={id}
              href={`/activity/events/${event.slug}`}
              label="イベント"
              title={event.title}
              badge={
                <ActivityBadge tone={coming ? "bg-mint" : stageTone[stage]}>
                  {coming ? t("registered") : activity(`stage.${stage}`)}
                </ActivityBadge>
              }
            >
              {range(event.startsAt, event.endsAt)}
              <span className="block">{event.place}</span>
            </Row>
          );
        }}
      />
      <OwnList<OwnEntry>
        path="me/giveaway-entries"
        title={t("entries")}
        empty={t("entriesEmpty")}
        action={
          <TransitionLink href="/activity/giveaways" transitionLabel="プレゼント" className="chip min-h-11">
            {t("toGiveaways")}
          </TransitionLink>
        }
        render={({ id, giveaway, result }) => (
          <Row
            key={id}
            href={`/activity/giveaways/${giveaway.slug}`}
            label="プレゼント"
            title={giveaway.title}
            badge={<ActivityBadge tone={resultTone[result]}>{t(`result.${result}`)}</ActivityBadge>}
          >
            {t("prize", { prize: giveaway.prize })}
          </Row>
        )}
      />
      <OwnList<OwnSubmission>
        path="me/quest-submissions"
        title={t("quests")}
        empty={t("questsEmpty")}
        action={
          <TransitionLink href="/activity/quests" transitionLabel="クエスト" className="chip min-h-11">
            {t("toQuests")}
          </TransitionLink>
        }
        render={({ id, quest, available, submission }) => {
          const status = submission.status ?? "PENDING";
          return (
            <Row
              key={id}
              href={available ? `/activity/quests/${quest.slug}` : null}
              label="クエスト"
              title={quest.title}
              badge={<ActivityBadge tone={submissionTone[status]}>{t(`submission.${status}`)}</ActivityBadge>}
            >
              {activity("quests.reward", { amount: formatAmount(submission.reward ?? quest.reward) })}
              {submission.reason && <span className="block">{t("reason", { reason: submission.reason })}</span>}
            </Row>
          );
        }}
      />
    </div>
  );
}

export function MyActivity() {
  const t = useTranslations("myActivity");
  const user = useSession();

  if (user === undefined) {
    return (
      <div role="status" className="grid gap-12 lg:grid-cols-3 lg:gap-8">
        <span className="sr-only">{t("loading")}</span>
        <div className="h-48 animate-pulse rounded-cel bg-mist" />
        <div className="h-48 animate-pulse rounded-cel bg-mist" />
        <div className="h-48 animate-pulse rounded-cel bg-mist" />
      </div>
    );
  }

  if (user === null) {
    return (
      <div className="flex flex-col items-center gap-4 py-8 text-center">
        <Image src="/brand/mascot.webp" alt="" width={150} height={304} />
        <p className="max-w-md text-lg font-extrabold text-balance">{t("signedOut")}</p>
        <button type="button" onClick={() => askToSignIn(() => undefined)} className="btn btn-sun">
          {t("signIn")}
        </button>
      </div>
    );
  }

  return <OwnLists key={user.id} />;
}
