"use client";

import { Star1 } from "iconsax-reactjs";
import { useLocale, useTranslations } from "next-intl";
import { useId, useState, type FormEvent } from "react";

import { ReviewPhotosInput } from "@/components/store/review-photos-input";
import { askToSignIn } from "@/components/store/session-store";
import type { OwnReview, ReviewPhoto } from "@/lib/api/types";
import { request, statusOf } from "@/lib/backend";
import { maxReviewText, ratings } from "@/lib/reviews";
import { cn } from "@/lib/utils";

type Problem = "ratingMissing" | "reviewLimit" | "reviewFailed";

export function ReviewForm({
  slug,
  review,
  onSaved,
  onExists,
  onCancel,
}: {
  slug: string;
  review: OwnReview | null;
  onSaved: (review: OwnReview) => void;
  onExists: () => void;
  onCancel: () => void;
}) {
  const t = useTranslations("reviews");
  const locale = useLocale();
  const id = useId();
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [text, setText] = useState(review?.text ?? "");
  const [photos, setPhotos] = useState<ReviewPhoto[]>(review?.photos ?? []);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);

  async function save() {
    setSaving(true);
    setProblem(null);
    try {
      const body = { rating, text: text.trim(), photoIds: photos.map((photo) => photo.id) };
      onSaved(
        await (review
          ? request<OwnReview>(`/api/backend/reviews/${review.id}`, { method: "PUT", body, locale })
          : request<OwnReview>(`/api/backend/products/${encodeURIComponent(slug)}/reviews`, {
              method: "POST",
              body,
              locale,
            })),
      );
    } catch (error) {
      const status = statusOf(error);
      if (status === 401) askToSignIn(() => void save());
      else if (status === 409 && !review) onExists();
      else setProblem(status === 429 ? "reviewLimit" : "reviewFailed");
    } finally {
      setSaving(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (saving || uploading) return;
    if (rating === 0) return setProblem("ratingMissing");
    void save();
  }

  return (
    <form onSubmit={submit} noValidate className="cel space-y-5 bg-paper p-5">
      <fieldset>
        <legend className="text-sm font-extrabold">{t("rating")}</legend>
        <div className="-ml-2 flex">
          {ratings.map((value) => (
            <label
              key={value}
              className="grid size-12 cursor-pointer place-items-center rounded-full transition-transform duration-200 ease-pop hover:scale-110 has-focus-visible:outline-3 has-focus-visible:outline-sakura"
            >
              <input
                type="radio"
                name={`${id}-rating`}
                value={value}
                checked={rating === value}
                onChange={() => {
                  setRating(value);
                  setProblem(null);
                }}
                aria-label={t("rated", { rating: value })}
                className="sr-only"
              />
              <Star1 size={34} variant="Bold" className={cn(value <= rating ? "text-sun-deep" : "text-mist-deep")} />
            </label>
          ))}
        </div>
      </fieldset>
      <div className="space-y-1.5">
        <label htmlFor={`${id}-text`} className="block text-sm font-extrabold">
          {t("text")}
        </label>
        <textarea
          id={`${id}-text`}
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={maxReviewText}
          rows={5}
          placeholder={t("textPlaceholder")}
          className="field block rounded-cel py-3"
        />
      </div>
      <ReviewPhotosInput
        photos={photos}
        busy={uploading || saving}
        onAdd={(photo) => setPhotos((current) => [...current, photo])}
        onRemove={(photoId) => setPhotos((current) => current.filter((photo) => photo.id !== photoId))}
        onBusyChange={setUploading}
        onSignedOut={askToSignIn}
      />
      <p className="text-sm font-medium text-ink-soft">{review ? t("editNote") : t("newNote")}</p>
      <p role="alert" className="text-sm font-bold text-danger empty:hidden">
        {problem && t(problem)}
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={saving || uploading} className="btn btn-sun flex-1">
          {saving ? t("saving") : uploading ? t("uploading") : t("send")}
        </button>
        <button type="button" onClick={onCancel} disabled={saving} className="btn btn-paper">
          {t("cancel")}
        </button>
      </div>
    </form>
  );
}
