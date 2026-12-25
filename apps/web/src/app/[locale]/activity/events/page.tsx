import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { EventCard } from "@/components/store/activity-cards";
import { BackChip } from "@/components/store/activity-details";
import { ActivityList } from "@/components/store/activity-list";
import { PageHero } from "@/components/store/page-hero";
import { Pager } from "@/components/store/pager";
import { Link } from "@/i18n/navigation";
import { activityHref, activityPageSize, readActivityFilters } from "@/lib/activity";
import { getEvents } from "@/lib/api/store";
import { pageMetadata } from "@/lib/seo";

const path = "/activity/events";

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/[locale]/activity/events">): Promise<Metadata> {
  const { locale } = await params;
  const filters = readActivityFilters(await searchParams);
  const t = await getTranslations({ locale, namespace: "activity.events" });
  return pageMetadata({
    locale,
    path: activityHref(path, filters),
    title: t(filters.past ? "past" : "title"),
    description: t("text"),
  });
}

export default async function EventsPage({ params, searchParams }: PageProps<"/[locale]/activity/events">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { past, page } = readActivityFilters(await searchParams);
  const [t, common, events] = await Promise.all([
    getTranslations("activity.events"),
    getTranslations("activity"),
    getEvents(locale, { past, page, size: activityPageSize }),
  ]);

  return (
    <>
      <PageHero title={t("title")} text={t("text")} kana="イベント" accent="sakura" />
      <div className="wrap py-10 sm:py-14">
        <div className="mb-8 flex flex-wrap gap-2">
          <BackChip href="/activity" label="イベント" lang="en">
            {common("title")}
          </BackChip>
          <Link href={path} aria-current={!past} className="chip min-h-11" scroll={false}>
            {t("upcoming")}
          </Link>
          <Link href={activityHref(path, { past: true })} aria-current={past} className="chip min-h-11" scroll={false}>
            {t("past")}
          </Link>
        </div>
        <ActivityList
          key={`${past}-${page}`}
          items={events && events.content}
          empty={t(page > 0 ? "emptyPage" : past ? "emptyPast" : "empty")}
          mascot
          render={(event) => <EventCard event={event} heading="h2" />}
        />
        {events && (
          <Pager page={page} total={events.totalPages} href={(next) => activityHref(path, { past, page: next })} />
        )}
      </div>
    </>
  );
}
