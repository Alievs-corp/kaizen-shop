import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ActivityArt } from "@/components/store/activity-art";
import { ActivityBadge, questTone } from "@/components/store/activity-badge";
import { BackChip, QuestFacts } from "@/components/store/activity-details";
import { ActivityText } from "@/components/store/activity-facts";
import { QuestSubmission } from "@/components/store/quest-submission";
import { SignInDialog } from "@/components/store/sign-in-dialog";
import { getQuest } from "@/lib/api/store";
import { formatAmount } from "@/lib/money";
import { pageMetadata } from "@/lib/seo";

type Props = PageProps<"/[locale]/activity/quests/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const [t, found] = await Promise.all([
    getTranslations({ locale, namespace: "activity.quests" }),
    getQuest(locale, slug),
  ]);
  if (!found) return {};
  const { quest, description } = found;
  const reward = t("reward", { amount: formatAmount(quest.reward) });
  return pageMetadata({
    locale,
    path: `/activity/quests/${quest.slug}`,
    title: quest.title,
    description: `${t("kind")}. ${reward}. ${description}`.trim().slice(0, 160),
    image: quest.imageUrl,
  });
}

export default async function QuestPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const found = await getQuest(locale, slug);
  if (!found) notFound();
  const { quest, description } = found;
  const t = await getTranslations("activity");

  return (
    <>
      <div className="wrap grid gap-8 py-6 lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:py-12">
        <div className="space-y-6 lg:sticky lg:top-28 lg:self-start">
          <BackChip href="/activity/quests" label="クエスト">
            {t("quests.title")}
          </BackChip>
          <ActivityArt
            kind="QUEST"
            accent={quest.accent}
            imageUrl={quest.imageUrl}
            alt={quest.title}
            priority
            sizes="(min-width: 1024px) 640px, 100vw"
            className="cel aspect-4/3"
          />
        </div>
        <div className="min-w-0 space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <ActivityBadge tone="bg-paper">{t("quests.kind")}</ActivityBadge>
            <ActivityBadge tone={questTone[quest.phase]}>{t(`questPhase.${quest.phase}`)}</ActivityBadge>
          </div>
          <h1 className="rise display text-5xl break-words text-balance sm:text-6xl">{quest.title}</h1>
          <QuestFacts quest={quest} />
          <ActivityText title={t("quests.task")} text={description} />
          <QuestSubmission quest={quest} />
        </div>
      </div>
      <SignInDialog />
    </>
  );
}
