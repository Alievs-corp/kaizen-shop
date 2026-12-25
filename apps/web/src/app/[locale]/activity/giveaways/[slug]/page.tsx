import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ActivityArt } from "@/components/store/activity-art";
import { ActivityBadge, phaseTone } from "@/components/store/activity-badge";
import { BackChip, GiveawayFacts } from "@/components/store/activity-details";
import { ActivityText } from "@/components/store/activity-facts";
import { GiveawayEntry } from "@/components/store/giveaway-entry";
import { SignInDialog } from "@/components/store/sign-in-dialog";
import { getGiveaway } from "@/lib/api/store";
import { pageMetadata } from "@/lib/seo";

type Props = PageProps<"/[locale]/activity/giveaways/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const [t, found] = await Promise.all([
    getTranslations({ locale, namespace: "activity" }),
    getGiveaway(locale, slug),
  ]);
  if (!found) return {};
  const { giveaway } = found;
  return pageMetadata({
    locale,
    path: `/activity/giveaways/${giveaway.slug}`,
    title: giveaway.title,
    description: `${t(`giveawayKind.${giveaway.kind}`)}. ${t("facts.prize")}: ${giveaway.prize}`.slice(0, 160),
    image: giveaway.imageUrl,
  });
}

export default async function GiveawayPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const found = await getGiveaway(locale, slug);
  if (!found) notFound();
  const { giveaway, rules } = found;
  const t = await getTranslations("activity");

  return (
    <>
      <div className="wrap grid gap-8 py-6 lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:py-12">
        <div className="space-y-6 lg:sticky lg:top-28 lg:self-start">
          <BackChip href="/activity/giveaways" label="プレゼント">
            {t("giveaways.title")}
          </BackChip>
          <ActivityArt
            kind={giveaway.kind}
            accent={giveaway.accent}
            imageUrl={giveaway.imageUrl}
            alt={giveaway.title}
            priority
            sizes="(min-width: 1024px) 640px, 100vw"
            className="cel aspect-4/3"
          />
        </div>
        <div className="min-w-0 space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <ActivityBadge tone="bg-paper">{t(`giveawayKind.${giveaway.kind}`)}</ActivityBadge>
            <ActivityBadge tone={phaseTone[giveaway.phase]}>{t(`phase.${giveaway.phase}`)}</ActivityBadge>
          </div>
          <h1 className="rise display text-5xl break-words text-balance sm:text-6xl">{giveaway.title}</h1>
          <GiveawayFacts giveaway={giveaway} />
          <ActivityText title={t("giveaways.rules")} text={rules} />
          <GiveawayEntry giveaway={giveaway} />
        </div>
      </div>
      <SignInDialog />
    </>
  );
}
