"use client";

import { toast } from "sonner";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { useDeleteCategoryMutation } from "@/lib/admin/api/categories";
import { describeError, isAdminApiError } from "@/lib/admin/api/errors";
import type { AdminCategory } from "@/lib/admin/types";

export function DeleteCategoryDialog({
  category,
  categories,
  onClose,
  onDeleted,
}: {
  category: AdminCategory;
  categories: readonly AdminCategory[];
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const [deleteCategory] = useDeleteCategoryMutation();
  const childCount = categories.filter((item) => item.parentId === category.id).length;
  const inUse = category.productCount > 0 || childCount > 0;

  async function confirm() {
    try {
      await deleteCategory(category.id).unwrap();
    } catch (error) {
      if (isAdminApiError(error) && error.status === 409) {
        return "Kateqoriya silinmədi: ona bağlı məhsul və ya alt kateqoriya var. Əvvəlcə onları başqa kateqoriyaya köçürün, ya da silmək əvəzinə kateqoriyanı gizlədin.";
      }
      return describeError(error);
    }
    toast.success(`«${category.name.az}» silindi.`);
    onDeleted?.();
    return null;
  }

  return (
    <ConfirmDialog
      title={`«${category.name.az}» silinsin?`}
      description={
        inUse
          ? `Bu kateqoriyada məhsul sayı: ${category.productCount}, alt kateqoriya sayı: ${childCount}. İçi boş olmayan kateqoriya silinmir.`
          : "Bu əməliyyat geri qaytarılmır."
      }
      confirmLabel="Sil"
      destructive
      onClose={onClose}
      onConfirm={confirm}
    />
  );
}
