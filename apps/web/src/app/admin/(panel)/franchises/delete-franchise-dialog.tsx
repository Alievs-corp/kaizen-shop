"use client";

import { toast } from "sonner";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { describeError, isAdminApiError } from "@/lib/admin/api/errors";
import { useDeleteFranchiseMutation } from "@/lib/admin/api/franchises";
import type { AdminFranchise } from "@/lib/admin/types";

export function DeleteFranchiseDialog({
  franchise,
  onClose,
  onDeleted,
}: {
  franchise: AdminFranchise;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const [deleteFranchise] = useDeleteFranchiseMutation();

  async function confirm() {
    try {
      await deleteFranchise(franchise.id).unwrap();
    } catch (error) {
      if (isAdminApiError(error) && error.status === 409) {
        return "Silinmədi: bu kainata bağlı məhsul və ya Mystery Box var. Onları başqa kainata köçürün, ya da silmək əvəzinə gizlədin.";
      }
      return describeError(error);
    }
    toast.success(`«${franchise.name.az}» silindi.`);
    onDeleted?.();
    return null;
  }

  return (
    <ConfirmDialog
      title={`«${franchise.name.az}» silinsin?`}
      description={
        franchise.productCount > 0
          ? `Bu kainatda məhsul sayı: ${franchise.productCount}. Məhsulu olan kainat silinmir.`
          : "Bu əməliyyat geri qaytarılmır."
      }
      confirmLabel="Sil"
      destructive
      onClose={onClose}
      onConfirm={confirm}
    />
  );
}
