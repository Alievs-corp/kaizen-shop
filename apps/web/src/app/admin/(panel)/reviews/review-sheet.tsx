"use client";

import { Verify } from "iconsax-reactjs";
import Image from "next/image";
import { useId, useState } from "react";
import { toast } from "sonner";

import { FormAlert } from "@/components/admin/form";
import { ReviewStatusBadge } from "@/components/admin/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { describeError, isAdminApiError } from "@/lib/admin/api/errors";
import {
  useChangeReviewStatusMutation,
  useDeleteReviewReplyMutation,
  useSaveReviewReplyMutation,
} from "@/lib/admin/api/reviews";
import { formatDateTime } from "@/lib/admin/format";
import { maxReplyText, reviewSubject } from "@/lib/admin/reviews";
import type { AdminReview } from "@/lib/admin/types";
import { imageVariant } from "@/lib/media";

import { Rating } from "./rating";

export function ReviewSheet({ review: opened, onClose }: { review: AdminReview; onClose: () => void }) {
  const replyId = useId();
  const [review, setReview] = useState(opened);
  const [reply, setReply] = useState(opened.reply?.text ?? "");
  const [error, setError] = useState<string | null>(null);
  const [changeStatus, statusChange] = useChangeReviewStatusMutation();
  const [saveReply, replySave] = useSaveReviewReplyMutation();
  const [deleteReply, replyRemoval] = useDeleteReviewReplyMutation();
  const busy = statusChange.isLoading || replySave.isLoading || replyRemoval.isLoading;
  const text = reply.trim();

  async function run(task: () => Promise<AdminReview>, done: string) {
    setError(null);
    try {
      setReview(await task());
      toast.success(done);
      return true;
    } catch (failure) {
      if (isAdminApiError(failure) && failure.status === 409) {
        toast.error("Müəllif bu rəyi dəyişib. Siyahı yeniləndi: yeni mətni oxuyub qərar verin.");
        onClose();
      } else {
        setError(describeError(failure));
      }
      return false;
    }
  }

  function decide(status: "APPROVED" | "REJECTED") {
    return run(
      () => changeStatus({ id: review.id, status, revision: review.revision }).unwrap(),
      status === "APPROVED" ? "Rəy dərc olundu." : "Rəy rədd edildi.",
    );
  }

  async function removeReply() {
    if (await run(() => deleteReply(review.id).unwrap(), "Cavab silindi.")) setReply("");
  }

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <SheetContent className="w-full sm:max-w-lg">
        <div className="flex flex-col gap-1 border-b border-border p-5 pr-14">
          <SheetTitle className="text-lg break-words">{reviewSubject(review)}</SheetTitle>
          <SheetDescription>
            {review.authorName || "Adsız müştəri"}, {formatDateTime(review.createdAt)}
          </SheetDescription>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5">
          <FormAlert message={error} />
          <div className="flex flex-wrap items-center gap-3">
            <Rating value={review.rating} />
            <ReviewStatusBadge status={review.status} />
            {review.verifiedPurchase ? (
              <Badge variant="success">
                <Verify aria-hidden="true" />
                Alış təsdiqlənib
              </Badge>
            ) : null}
          </div>
          {review.text ? (
            <p className="break-words whitespace-pre-line">{review.text}</p>
          ) : (
            <p className="text-muted-foreground">Müştəri yalnız ulduz qoyub, mətn yazmayıb.</p>
          )}
          {review.photos.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {review.photos.map((photo, index) => (
                <li key={photo}>
                  <a
                    href={photo}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Şəkil ${index + 1}: böyük ölçüdə aç`}
                    className="relative block size-24 overflow-hidden rounded-md border border-border bg-mist"
                  >
                    <Image src={imageVariant(photo, 320)} alt="" fill unoptimized className="object-cover" />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="flex flex-col gap-2 border-t border-border pt-5">
            <Label htmlFor={replyId}>Mağazanın cavabı</Label>
            <Textarea
              id={replyId}
              value={reply}
              maxLength={maxReplyText}
              onChange={(event) => setReply(event.target.value)}
              aria-describedby={`${replyId}-hint`}
            />
            <p id={`${replyId}-hint`} className="text-xs text-muted-foreground">
              Cavab dərc olunmuş rəyin altında hamıya görünür.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                disabled={busy || !text || text === review.reply?.text}
                onClick={() => run(() => saveReply({ id: review.id, text }).unwrap(), "Cavab yadda saxlanıldı.")}
              >
                Cavabı saxla
              </Button>
              {review.reply ? (
                <Button variant="ghost" className="text-destructive" disabled={busy} onClick={removeReply}>
                  Cavabı sil
                </Button>
              ) : null}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap justify-end gap-2 border-t border-border p-5">
          {review.status !== "REJECTED" ? (
            <Button variant="outline" disabled={busy} onClick={() => decide("REJECTED")}>
              Rədd et
            </Button>
          ) : null}
          {review.status !== "APPROVED" ? (
            <Button disabled={busy} onClick={() => decide("APPROVED")}>
              Dərc et
            </Button>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
