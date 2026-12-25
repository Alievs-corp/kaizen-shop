"use client";

import { toast } from "sonner";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { useDeleteBranchMutation } from "@/lib/admin/api/branches";
import { describeError } from "@/lib/admin/api/errors";
import type { AdminBranch } from "@/lib/admin/types";

export function DeleteBranchDialog({
  branch,
  onClose,
  onDeleted,
}: {
  branch: AdminBranch;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const [deleteBranch] = useDeleteBranchMutation();

  async function confirm() {
    try {
      await deleteBranch(branch.id).unwrap();
    } catch (error) {
      return describeError(error);
    }
    toast.success(`«${branch.name}» silindi.`);
    onDeleted?.();
    return null;
  }

  return (
    <ConfirmDialog
      title={`«${branch.name}» silinsin?`}
      description="Bu əməliyyat geri qaytarılmır. Filial müvəqqəti bağlıdırsa, silmək əvəzinə gizlədin."
      confirmLabel="Sil"
      destructive
      onClose={onClose}
      onConfirm={confirm}
    />
  );
}
