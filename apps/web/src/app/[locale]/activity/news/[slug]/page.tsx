import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ActivityArt } from "@/components/store/activity-art";
import { BackChip, PublishedDay } from "@/components/store/activity-details";
import { getNewsPost } from "@/lib/api/store";
import { pageMetadata } from "@/lib/seo";

type Props = PageProps<"/[locale]/activity/news/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const found = await getNewsPost(locale, slug);
  if (!found) return {};
  const { post, body } = found;
  return pageMetadata({
    locale,
    path: `/activity/news/${post.slug}`,
    title: post.title,
    description: (post.summary || body).slice(0, 160),
    image: post.imageUrl,
  });
}

export default async function NewsPostPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const found = await getNewsPost(locale, slug);
  if (!found) notFound();
  const { post, body } = found;
  const t = await getTranslations("activity.news");

  return (
    <article className="wrap py-6 lg:py-12">
      <div className="mx-auto max-w-3xl space-y-6">
        <BackChip href="/activity/news" label="ニュース">
          {t("title")}
        </BackChip>
        {post.imageUrl && (
          <ActivityArt
            kind="NEWS"
            accent={post.accent}
            imageUrl={post.imageUrl}
            alt={post.title}
            priority
            sizes="(min-width: 800px) 768px, 100vw"
            className="cel aspect-16/9"
          />
        )}
        <p className="font-bold text-ink-soft">
          <PublishedDay value={post.publishedAt} />
        </p>
        <h1 className="rise display text-5xl break-words text-balance sm:text-7xl">{post.title}</h1>
        {post.summary && <p className="text-lg font-extrabold break-words">{post.summary}</p>}
        <p className="border-t-2 border-ink pt-6 leading-relaxed font-medium break-words whitespace-pre-line">{body}</p>
      </div>
    </article>
  );
}
