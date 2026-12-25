"use client";

import { toast } from "sonner";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { describeError, isAdminApiError } from "@/lib/admin/api/errors";
import { useDeleteMysteryBoxMutation } from "@/lib/admin/api/mystery-boxes";
import type { AdminMysteryBox } from "@/lib/admin/types";

export function DeleteBoxDialog({
  box,
  onClose,
  onDeleted,
}: {
  box: AdminMysteryBox;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const [deleteBox] = useDeleteMysteryBoxMutation();

  async function confirm() {
    try {
      await deleteBox(box.id).unwrap();
    } catch (error) {
      if (isAdminApiError(error) && error.status === 409) {
        return "Silinmədi: bu qutu artıq satılıb. Silmək əvəzinə onu gizlədin.";
      }
      return describeError(error);
    }
    toast.success(`«${box.name.az}» silindi.`);
    onDeleted?.();
    return null;
  }

  return (
    <ConfirmDialog
      title={`«${box.name.az}» silinsin?`}
      description={
        box.soldCount > 0
          ? `Bu qutudan satılıb: ${box.soldCount}. Satılmış qutu silinmir, onu gizlədə bilərsiniz.`
          : "Bu əməliyyat geri qaytarılmır."
      }
      confirmLabel="Sil"
      destructive
      onClose={onClose}
      onConfirm={confirm}
    />
  );
}
