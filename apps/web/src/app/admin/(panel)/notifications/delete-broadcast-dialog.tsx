"use client";

import { toast } from "sonner";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { useDeleteBroadcastMutation } from "@/lib/admin/api/broadcasts";
import { describeError } from "@/lib/admin/api/errors";
import type { AdminBroadcast } from "@/lib/admin/broadcasts";

export function DeleteBroadcastDialog({
  broadcast,
  onClose,
  onDeleted,
}: {
  broadcast: AdminBroadcast;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const [deleteBroadcast] = useDeleteBroadcastMutation();

  async function confirm() {
    onDeleted?.();
    try {
      await deleteBroadcast(broadcast.id).unwrap();
    } catch (error) {
      return describeError(error);
    }
    toast.success("Qaralama silindi.");
    return null;
  }

  return (
    <ConfirmDialog
      title="Qaralama silinsin?"
      description="Bu əməliyyat geri qaytarılmır."
      confirmLabel="Sil"
      destructive
      onClose={onClose}
      onConfirm={confirm}
    />
  );
}
