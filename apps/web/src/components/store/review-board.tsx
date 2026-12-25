"use client";

import { Edit2, Verify } from "iconsax-reactjs";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { OwnReviewCard } from "@/components/store/own-review-card";
import { ReviewBody } from "@/components/store/review-body";
import { ReviewForm } from "@/components/store/review-form";
import { askToSignIn, useSession } from "@/components/store/session-store";
import { useOwnReview } from "@/components/store/use-own-review";
import { usePages } from "@/components/store/use-pages";
import type { OwnReview, Page, Review } from "@/lib/api/types";
import { reviewsPerPage } from "@/lib/reviews";

type Mode = "closed" | "new" | "edit";

export function ReviewBoard({ slug, initial }: { slug: string; initial: Page<Review> | null }) {
  const t = useTranslations("reviews");
  const user = useSession();
  const own = useOwnReview(slug, user?.id);
  const list = usePages<Review>(`products/${encodeURIComponent(slug)}/reviews`, reviewsPerPage, initial);
  const [mode, setMode] = useState<Mode>("closed");
  const [notice, setNotice] = useState<"exists" | "deleted" | null>(null);
  const [removed, setRemoved] = useState<string | null>(null);
  const others = list.items?.filter((review) => review.id !== own.review?.id && review.id !== removed) ?? null;
  const writing = mode === "edit" || (mode === "new" && own.review === null);

  function write() {
    setNotice(null);
    if (user) setMode("new");
    else askToSignIn(() => setMode("new"));
  }

  function finish(review: OwnReview | null) {
    own.change(review);
    setMode("closed");
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.5fr] lg:items-start lg:gap-14">
      <div className="space-y-4 lg:sticky lg:top-28">
        {writing ? (
          <ReviewForm
            slug={slug}
            review={mode === "edit" ? own.review : null}
            onSaved={finish}
            onExists={() => {
              setNotice("exists");
              setMode("closed");
              own.reload();
            }}
            onCancel={() => setMode("closed")}
          />
        ) : own.review && user ? (
          <OwnReviewCard
            key={own.review.id}
            review={own.review}
            onEdit={() => {
              setNotice(null);
              setMode("edit");
            }}
            onDeleted={() => {
              setRemoved(own.review?.id ?? null);
              setNotice("deleted");
              finish(null);
            }}
          />
        ) : own.failed ? (
          <div role="alert" className="space-y-3">
            <p className="font-bold">{t("ownFailed")}</p>
            <button type="button" onClick={own.reload} className="chip min-h-11 cursor-pointer">
              {t("retry")}
            </button>
          </div>
        ) : user === undefined || !own.known ? (
          <div aria-busy="true" className="h-28 animate-pulse rounded-cel bg-mist" />
        ) : (
          <div className="space-y-4">
            <p className="font-medium text-ink-soft">{t("invite")}</p>
            <button type="button" onClick={write} className="btn btn-sun">
              <Edit2 size={20} />
              {t("write")}
            </button>
          </div>
        )}
        <p role="status" className="font-bold empty:hidden">
          {notice && t(notice)}
        </p>
      </div>

      <div className="min-w-0">
        {others === null && !list.failed && (
          <div aria-busy="true" className="space-y-4">
            <div className="h-32 animate-pulse rounded-cel bg-mist" />
            <div className="h-32 animate-pulse rounded-cel bg-mist" />
          </div>
        )}
        {others?.length === 0 && !list.hasMore && (
          <p className="rounded-cel border-2 border-dashed border-ink p-6 text-lg font-extrabold">
            {own.review ? t("noOthers") : t("empty")}
          </p>
        )}
        {others && others.length > 0 && (
          <ul className="space-y-4">
            {others.map((review) => (
              <li key={review.id} className="rounded-cel border-2 border-ink bg-paper p-5">
                <article>
                  <h3 className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-extrabold">
                    {review.authorName ?? t("anonymous")}
                    {review.verifiedPurchase && (
                      <span className="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-mint px-2.5 py-0.5 text-xs">
                        <Verify size={14} />
                        {t("verified")}
                      </span>
                    )}
                  </h3>
                  <ReviewBody {...review} />
                </article>
              </li>
            ))}
          </ul>
        )}
        {list.failed && (
          <div role="alert" className="mt-5 flex flex-wrap items-center gap-3">
            <p className="font-bold">{t("loadFailed")}</p>
            <button type="button" onClick={list.items ? list.more : list.reload} className="chip min-h-11 cursor-pointer">
              {t("retry")}
            </button>
          </div>
        )}
        {list.hasMore && !list.failed && (
          <button type="button" onClick={list.more} disabled={list.busy} className="btn btn-paper mt-6">
            {list.busy ? t("loading") : t("more")}
          </button>
        )}
      </div>
    </div>
  );
}
