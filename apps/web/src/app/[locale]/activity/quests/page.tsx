import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { QuestCard } from "@/components/store/activity-cards";
import { BackChip } from "@/components/store/activity-details";
import { ActivityList } from "@/components/store/activity-list";
import { PageHero } from "@/components/store/page-hero";
import { Pager } from "@/components/store/pager";
import { activityHref, activityPageSize, readActivityFilters } from "@/lib/activity";
import { getQuests } from "@/lib/api/store";
import { pageMetadata } from "@/lib/seo";

const path = "/activity/quests";

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/[locale]/activity/quests">): Promise<Metadata> {
  const { locale } = await params;
  const { page } = readActivityFilters(await searchParams);
  const t = await getTranslations({ locale, namespace: "activity.quests" });
  return pageMetadata({ locale, path: activityHref(path, { page }), title: t("title"), description: t("text") });
}

export default async function QuestsPage({ params, searchParams }: PageProps<"/[locale]/activity/quests">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { page } = readActivityFilters(await searchParams);
  const [t, common, found] = await Promise.all([
    getTranslations("activity.quests"),
    getTranslations("activity"),
    getQuests(locale, { page, size: activityPageSize }),
  ]);

  return (
    <>
      <PageHero title={t("title")} text={t("text")} kana="クエスト" accent="mint" />
      <div className="wrap py-10 sm:py-14">
        <div className="mb-8">
          <BackChip href="/activity" label="イベント" lang="en">
            {common("title")}
          </BackChip>
        </div>
        <ActivityList
          items={found && found.content}
          empty={t(page > 0 ? "emptyPage" : "empty")}
          mascot
          render={(quest) => <QuestCard quest={quest} heading="h2" />}
        />
        {found && <Pager page={page} total={found.totalPages} href={(next) => activityHref(path, { page: next })} />}
      </div>
    </>
  );
}
