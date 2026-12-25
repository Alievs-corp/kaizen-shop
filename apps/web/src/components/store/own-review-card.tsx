"use client";

import { Edit2, Trash } from "iconsax-reactjs";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { ReviewBody } from "@/components/store/review-body";
import { askToSignIn } from "@/components/store/session-store";
import type { OwnReview, ReviewStatus } from "@/lib/api/types";
import { request, statusOf } from "@/lib/backend";
import { cn } from "@/lib/utils";

const statusTone: Record<ReviewStatus, string> = {
  PENDING: "bg-sun",
  APPROVED: "bg-mint",
  REJECTED: "bg-mist-deep",
};

export function OwnReviewCard({
  review,
  onEdit,
  onDeleted,
}: {
  review: OwnReview;
  onEdit: () => void;
  onDeleted: () => void;
}) {
  const t = useTranslations("reviews");
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function remove() {
    setBusy(true);
    setFailed(false);
    try {
      await request<null>(`/api/backend/reviews/${review.id}`, { method: "DELETE" });
      onDeleted();
    } catch (error) {
      const status = statusOf(error);
      if (status === 404) onDeleted();
      else if (status === 401) askToSignIn(() => void remove());
      else setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="cel space-y-4 bg-paper p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-extrabold">{t("own")}</h3>
        <span
          className={cn("rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-extrabold", statusTone[review.status])}
        >
          {t(`status.${review.status}`)}
        </span>
      </div>
      <ReviewBody {...review} photos={review.photos.map((photo) => photo.url)} />
      {review.status !== "APPROVED" && (
        <p role="status" className="text-sm font-medium text-ink-soft">
          {t(`statusNote.${review.status}`)}
        </p>
      )}
      <p role="alert" className="text-sm font-bold text-danger empty:hidden">
        {failed && t("deleteFailed")}
      </p>
      {asking ? (
        <div className="flex flex-wrap items-center gap-2">
          <p className="w-full font-extrabold">{t("deleteAsk")}</p>
          <button type="button" onClick={remove} disabled={busy} autoFocus className="chip min-h-11 cursor-pointer bg-sakura">
            {t("deleteYes")}
          </button>
          <button type="button" onClick={() => setAsking(false)} disabled={busy} className="chip min-h-11 cursor-pointer">
            {t("cancel")}
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onEdit} className="chip min-h-11 cursor-pointer">
            <Edit2 size={18} />
            {t("edit")}
          </button>
          <button type="button" onClick={() => setAsking(true)} className="chip min-h-11 cursor-pointer">
            <Trash size={18} />
            {t("delete")}
          </button>
        </div>
      )}
    </article>
  );
}
