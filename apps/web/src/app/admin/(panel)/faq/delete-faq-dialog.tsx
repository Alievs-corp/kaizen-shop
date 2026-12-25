"use client";

import { toast } from "sonner";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { describeError } from "@/lib/admin/api/errors";
import { useDeleteFaqMutation } from "@/lib/admin/api/faq";
import type { AdminFaqEntry } from "@/lib/admin/faq";

export function DeleteFaqDialog({
  entry,
  onClose,
  onDeleted,
}: {
  entry: AdminFaqEntry;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const [deleteFaq] = useDeleteFaqMutation();

  async function confirm() {
    try {
      await deleteFaq(entry.id).unwrap();
    } catch (error) {
      return describeError(error);
    }
    toast.success("Sual silindi.");
    onDeleted?.();
    return null;
  }

  return (
    <ConfirmDialog
      title={`«${entry.question.az}» silinsin?`}
      description="Bu əməliyyat geri qaytarılmır. Köməkçi bu cavabı daha verməyəcək. Müvəqqəti çıxarmaq üçün sualı gizlədin."
      confirmLabel="Sil"
      destructive
      onClose={onClose}
      onConfirm={confirm}
    />
  );
}
