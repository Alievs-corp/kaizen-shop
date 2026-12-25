"use client";

import { toast } from "sonner";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { describeError, isAdminApiError } from "@/lib/admin/api/errors";

export function DeleteRecordDialog({
  title,
  conflict,
  onDelete,
  onClose,
  onDeleted,
}: {
  title: string;
  conflict?: string;
  onDelete: () => Promise<unknown>;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  async function confirm() {
    try {
      await onDelete();
    } catch (error) {
      if (conflict && isAdminApiError(error) && error.status === 409) return conflict;
      return describeError(error);
    }
    toast.success(`«${title}» silindi.`);
    onDeleted?.();
    return null;
  }

  return (
    <ConfirmDialog
      title={`«${title}» silinsin?`}
      description="Bu əməliyyat geri qaytarılmır."
      confirmLabel="Sil"
      destructive
      onClose={onClose}
      onConfirm={confirm}
    />
  );
}
