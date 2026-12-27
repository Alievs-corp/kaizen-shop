"use client";

import { useId, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { describeError } from "@/lib/admin/api/errors";
import { useChangeOrderStatusMutation } from "@/lib/admin/api/orders";
import { maxOrderNote, orderActionLabels, orderStatusLabels } from "@/lib/admin/orders";
import type { Order, OrderStatus } from "@/lib/api/types";

export function OrderStatusDialog({
  order,
  status,
  onClose,
}: {
  order: Order;
  status: OrderStatus;
  onClose: () => void;
}) {
  const id = useId();
  const [note, setNote] = useState("");
  const [change] = useChangeOrderStatusMutation();
  const cancelling = status === "CANCELLED";

  return (
    <ConfirmDialog
      title={`№${order.number}: ${orderActionLabels[status] ?? orderStatusLabels[status]}`}
      description={
        cancelling
          ? "Məhsullar satışa, işlədilmiş bonus və kodlar müştəriyə qayıdacaq. Bunu geri almaq olmur."
          : `Yeni status: ${orderStatusLabels[status]}. Müştəri bildiriş alacaq.`
      }
      confirmLabel={cancelling ? "Sifarişi ləğv et" : "Təsdiqlə"}
      destructive={cancelling}
      onClose={onClose}
      onConfirm={async () => {
        try {
          await change({ id: order.id, status, note }).unwrap();
          toast.success(`№${order.number}: ${orderStatusLabels[status]}`);
          return null;
        } catch (error) {
          return describeError(error);
        }
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={id}>Qeyd</Label>
        <Textarea
          id={id}
          value={note}
          maxLength={maxOrderNote}
          aria-describedby={`${id}-hint`}
          onChange={(event) => setNote(event.target.value)}
        />
        <p id={`${id}-hint`} className="text-muted-foreground text-xs">
          Vacib deyil, yalnız əməkdaşlar görür.
        </p>
      </div>
    </ConfirmDialog>
  );
}
