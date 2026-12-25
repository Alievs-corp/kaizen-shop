"use client";

import { toast } from "sonner";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { describeError, isAdminApiError } from "@/lib/admin/api/errors";
import { useChangeProductRequestStatusMutation } from "@/lib/admin/api/product-requests";
import type { AdminProductRequest } from "@/lib/admin/types";

export function RequestStatusDialog({
  request,
  status,
  onClose,
}: {
  request: AdminProductRequest;
  status: "APPROVED" | "REJECTED";
  onClose: () => void;
}) {
  const [changeStatus] = useChangeProductRequestStatusMutation();
  const approving = status === "APPROVED";

  async function confirm() {
    try {
      await changeStatus({ id: request.id, status }).unwrap();
    } catch (error) {
      if (isAdminApiError(error) && error.status === 409) {
        return "İstək artıq satışda kimi bağlanıb, statusu dəyişmir.";
      }
      return describeError(error);
    }
    toast.success(approving ? `«${request.name}» siyahıya əlavə olundu.` : `«${request.name}» rədd edildi.`);
    return null;
  }

  return (
    <ConfirmDialog
      title={approving ? `«${request.name}» siyahıya əlavə olunsun?` : `«${request.name}» rədd edilsin?`}
      description={
        approving
          ? "İstək saytda hamıya görünəcək və müştərilər ona səs verə biləcək."
          : "İstək saytda görünməyəcək və eyni adla yenidən göndərilə bilməyəcək. Sonradan siyahıya qaytarmaq olar."
      }
      confirmLabel={approving ? "Siyahıya əlavə et" : "Rədd et"}
      destructive={!approving}
      onClose={onClose}
      onConfirm={confirm}
    />
  );
}
