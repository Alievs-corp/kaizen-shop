"use client";

import { toast } from "sonner";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { describeError } from "@/lib/admin/api/errors";
import { useChangeProductStatusMutation } from "@/lib/admin/api/products";
import { textOf } from "@/lib/admin/text";
import type { AdminProductRow } from "@/lib/admin/types";

export function ProductStatusDialog({ product, onClose }: { product: AdminProductRow; onClose: () => void }) {
  const [changeStatus] = useChangeProductStatusMutation();
  const archived = product.status === "ARCHIVED";
  const name = textOf(product.name);

  async function confirm() {
    try {
      await changeStatus({ id: product.id, status: archived ? "DRAFT" : "ARCHIVED" }).unwrap();
    } catch (error) {
      return describeError(error);
    }
    toast.success(archived ? `«${name}» qaralamalara qaytarıldı.` : `«${name}» arxivə göndərildi.`);
    return null;
  }

  return (
    <ConfirmDialog
      title={archived ? `«${name}» arxivdən çıxarılsın?` : `«${name}» arxivə göndərilsin?`}
      description={
        archived
          ? "Məhsul qaralama kimi qayıdır. Saytda göstərmək üçün statusunu «Aktiv» edin."
          : "Məhsul saytdan götürülür, məlumatları saxlanılır. İstənilən vaxt geri qaytara bilərsiniz."
      }
      confirmLabel={archived ? "Qaytar" : "Arxivə göndər"}
      onClose={onClose}
      onConfirm={confirm}
    />
  );
}
