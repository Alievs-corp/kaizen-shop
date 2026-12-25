import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ActivityArt } from "@/components/store/activity-art";
import { ActivityBadge, stageTone } from "@/components/store/activity-badge";
import { BackChip, EventFacts } from "@/components/store/activity-details";
import { ActivityText } from "@/components/store/activity-facts";
import { EventRegistration } from "@/components/store/event-registration";
import { JsonLd } from "@/components/store/json-ld";
import { SignInDialog } from "@/components/store/sign-in-dialog";
import { eventStage } from "@/lib/activity";
import { getEvent } from "@/lib/api/store";
import { pageMetadata } from "@/lib/seo";
import { eventJsonLd } from "@/lib/store-data";

type Props = PageProps<"/[locale]/activity/events/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const found = await getEvent(locale, slug);
  if (!found) return {};
  const { event, description } = found;
  return pageMetadata({
    locale,
    path: `/activity/events/${event.slug}`,
    title: event.title,
    description: (event.summary || description).slice(0, 160),
    image: event.imageUrl,
  });
}

export default async function EventPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const found = await getEvent(locale, slug);
  if (!found) notFound();
  const { event, description } = found;
  const t = await getTranslations("activity");
  const stage = eventStage(event);

  return (
    <>
      <JsonLd data={eventJsonLd(found, locale)} />
      <div className="wrap grid gap-8 py-6 lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:py-12">
        <div className="space-y-6 lg:sticky lg:top-28 lg:self-start">
          <BackChip href="/activity/events" label="イベント">
            {t("events.title")}
          </BackChip>
          <ActivityArt
            kind={event.kind}
            accent={event.accent}
            imageUrl={event.imageUrl}
            alt={event.title}
            priority
            sizes="(min-width: 1024px) 640px, 100vw"
            className="cel aspect-4/3"
          />
        </div>
        <div className="min-w-0 space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <ActivityBadge tone="bg-paper">{t(`eventKind.${event.kind}`)}</ActivityBadge>
            <ActivityBadge tone={stageTone[stage]}>{t(`stage.${stage}`)}</ActivityBadge>
          </div>
          <h1 className="rise display text-5xl break-words text-balance sm:text-6xl">{event.title}</h1>
          {event.summary && <p className="text-lg font-bold break-words">{event.summary}</p>}
          <EventFacts event={event} stage={stage} />
          <EventRegistration event={event} stage={stage} />
          <ActivityText title={t("events.about")} text={description} />
        </div>
      </div>
      <SignInDialog />
    </>
  );
}
