"use client";

import { useId, useState } from "react";
import { toast } from "sonner";

import { FormAlert } from "@/components/admin/form";
import { SubmissionStatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import type { AdminSubmission, SubmissionStatus } from "@/lib/admin/activity-types";
import { isAdminApiError } from "@/lib/admin/api/errors";
import { useDecideSubmissionMutation } from "@/lib/admin/api/quests";
import { contactOf, formatDateTime } from "@/lib/admin/format";
import { maxReason } from "@/lib/admin/quests";
import { describeRefusal } from "@/lib/admin/save-errors";

const changedMessage = "This submission has changed, read it again";

export function SubmissionSheet({
  questId,
  submission,
  onClose,
  onChanged,
}: {
  questId: string;
  submission: AdminSubmission;
  onClose: () => void;
  onChanged: () => void;
}) {
  const reasonId = useId();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [decide, { isLoading: busy }] = useDecideSubmissionMutation();
  const approved = submission.status === "APPROVED";

  async function save(status: SubmissionStatus, done: string) {
    setError(null);
    try {
      await decide({
        questId,
        id: submission.id,
        status,
        revision: submission.revision,
        reason: status === "REJECTED" ? reason.trim() : null,
      }).unwrap();
      toast.success(done);
      onClose();
    } catch (failure) {
      if (isAdminApiError(failure) && failure.message === changedMessage) {
        toast.error("Bu cavab artıq dəyişib. Siyahı yeniləndi: onu yenidən açıb qərar verin.");
        onChanged();
        onClose();
      } else {
        setError(describeRefusal(failure));
      }
    }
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
          <SheetTitle className="text-lg break-words">{submission.name || "Adsız müştəri"}</SheetTitle>
          <SheetDescription>
            {[contactOf(submission), formatDateTime(submission.submittedAt)].filter(Boolean).join(", ")}
          </SheetDescription>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5">
          <FormAlert message={error} />
          <div className="flex flex-wrap items-center gap-3">
            <SubmissionStatusBadge status={submission.status} />
            <span className="font-bold tabular-nums">{submission.reward} bonus</span>
          </div>
          <p className="break-words whitespace-pre-line">{submission.answer}</p>
          {submission.reviewedAt ? (
            <p className="text-xs text-muted-foreground">
              Yoxlanılıb: {[submission.reviewerName, formatDateTime(submission.reviewedAt)].filter(Boolean).join(", ")}
            </p>
          ) : null}
          {submission.reason ? (
            <div>
              <p className="font-bold">Rədd səbəbi</p>
              <p className="break-words whitespace-pre-line">{submission.reason}</p>
            </div>
          ) : null}
          {submission.status === "REJECTED" ? null : (
            <div className="flex flex-col gap-2 border-t border-border pt-5">
              <Label htmlFor={reasonId}>{approved ? "Bonusu geri almağın səbəbi" : "Rədd səbəbi"}</Label>
              <Textarea
                id={reasonId}
                value={reason}
                maxLength={maxReason}
                onChange={(event) => setReason(event.target.value)}
                aria-describedby={`${reasonId}-hint`}
              />
              <p id={`${reasonId}-hint`} className="text-xs text-muted-foreground">
                {approved
                  ? "Müştəri səbəbi görür. Bonusu artıq xərcləyibsə, balansı mənfi ola bilər."
                  : "Yalnız rədd edəndə lazımdır. Müştəri səbəbi görür və tapşırıq bitənə qədər yenidən cavab göndərə bilər."}
              </p>
            </div>
          )}
        </div>
        <div className="flex flex-wrap justify-end gap-2 border-t border-border p-5">
          {submission.status === "REJECTED" ? null : (
            <Button
              variant={approved ? "destructive" : "outline"}
              disabled={busy || !reason.trim()}
              onClick={() => save("REJECTED", approved ? "Bonus geri alındı." : "Cavab rədd edildi.")}
            >
              {approved ? "Bonusu geri al" : "Rədd et"}
            </Button>
          )}
          {approved ? null : (
            <Button disabled={busy} onClick={() => save("APPROVED", "Bonus verildi.")}>
              Təsdiqlə və bonus ver
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
