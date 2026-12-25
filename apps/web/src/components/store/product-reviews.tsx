import { getLocale, getTranslations } from "next-intl/server";

import { ReviewBoard } from "@/components/store/review-board";
import { SectionHead } from "@/components/store/section-head";
import { SignInDialog } from "@/components/store/sign-in-dialog";
import { getReviews } from "@/lib/api/store";
import { reviewsPerPage } from "@/lib/reviews";

export async function ProductReviews({ slug }: { slug: string }) {
  const locale = await getLocale();
  const [t, reviews] = await Promise.all([getTranslations("reviews"), getReviews(locale, slug, reviewsPerPage)]);
  return (
    <section id="reviews" className="wrap scroll-mt-24 py-14">
      <SectionHead title={t("title")} kana="レビュー" />
      <ReviewBoard key={slug} slug={slug} initial={reviews} />
      <SignInDialog />
    </section>
  );
}
