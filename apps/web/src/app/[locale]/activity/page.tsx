import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { EventCard, GiveawayCard, NewsCard, QuestCard } from "@/components/store/activity-cards";
import { ActivityList } from "@/components/store/activity-list";
import { PageHero } from "@/components/store/page-hero";
import { SectionHead } from "@/components/store/section-head";
import { TransitionLink } from "@/components/store/transition-link";
import { currentGiveaways, currentQuests } from "@/lib/activity";
import { getEvents, getGiveaways, getNews, getQuests } from "@/lib/api/store";
import { pageMetadata } from "@/lib/seo";

const shown = 6;

export async function generateMetadata({ params }: PageProps<"/[locale]/activity">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "activity" });
  return pageMetadata({ locale, path: "/activity", title: t("title"), description: t("description") });
}

export default async function ActivityPage({ params }: PageProps<"/[locale]/activity">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, events, giveaways, quests, news] = await Promise.all([
    getTranslations("activity"),
    getEvents(locale, { size: shown }),
    getGiveaways(locale, { size: shown }),
    getQuests(locale, { size: shown }),
    getNews(locale, { size: 3 }),
  ]);

  return (
    <>
      <PageHero title={t("title")} titleLang="en" text={t("text")} kana="イベント" accent="sakura">
        <TransitionLink href="/account/activity" transitionLabel="マイページ" className="btn btn-paper mt-6">
          {t("mine")}
        </TransitionLink>
      </PageHero>

      <section className="wrap py-12 sm:py-16">
        <SectionHead title={t("events.title")} kana="イベント" href="/activity/events" action={t("events.all")} />
        <ActivityList
          items={events && events.content}
          empty={t("events.empty")}
          mascot
          render={(event) => <EventCard event={event} />}
        />
        <TransitionLink
          href="/activity/events?past=true"
          transitionLabel="イベント"
          className="mt-6 inline-flex min-h-11 items-center font-extrabold underline underline-offset-4"
        >
          {t("events.past")}
        </TransitionLink>
      </section>

      <section className="bg-mist py-12 sm:py-16">
        <div className="wrap">
          <SectionHead
            title={t("giveaways.title")}
            kana="プレゼント"
            href="/activity/giveaways"
            action={t("giveaways.all")}
          />
          <ActivityList
            items={giveaways && currentGiveaways(giveaways.content)}
            empty={t("giveaways.emptyNow")}
            render={(giveaway) => <GiveawayCard giveaway={giveaway} />}
          />
        </div>
      </section>

      <section className="wrap py-12 sm:py-16">
        <SectionHead title={t("quests.title")} kana="クエスト" href="/activity/quests" action={t("quests.all")} />
        <ActivityList
          items={quests && currentQuests(quests.content)}
          empty={t("quests.emptyNow")}
          render={(quest) => <QuestCard quest={quest} />}
        />
      </section>

      <section className="bg-mist py-12 sm:py-16">
        <div className="wrap">
          <SectionHead title={t("news.title")} kana="ニュース" href="/activity/news" action={t("news.all")} />
          <ActivityList
            items={news && news.content}
            empty={t("news.empty")}
            render={(post) => <NewsCard post={post} />}
          />
        </div>
      </section>
    </>
  );
}
