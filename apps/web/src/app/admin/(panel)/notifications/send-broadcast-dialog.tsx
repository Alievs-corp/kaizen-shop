"use client";

import { toast } from "sonner";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { useActOnBroadcastMutation } from "@/lib/admin/api/broadcasts";
import { describeError } from "@/lib/admin/api/errors";
import type { AdminBroadcast } from "@/lib/admin/broadcasts";
import { formatCount } from "@/lib/admin/format";

export function SendBroadcastDialog({
  broadcast,
  recipients,
  onClose,
}: {
  broadcast: AdminBroadcast;
  recipients: number;
  onClose: () => void;
}) {
  const [act] = useActOnBroadcastMutation();

  async function confirm() {
    try {
      await act({ id: broadcast.id, action: "send" }).unwrap();
    } catch (error) {
      return describeError(error);
    }
    toast.success("Göndəriş başladı.");
    return null;
  }

  return (
    <ConfirmDialog
      title="Bildiriş göndərilsin?"
      description={`Razılıq vermiş ${formatCount(recipients)} müştəriyə ${
        broadcast.channel === "SMS" ? "SMS" : "sayt daxilində bildiriş"
      } gedəcək. Göndərilən mesajı geri götürmək olmur.`}
      confirmLabel="Göndər"
      onClose={onClose}
      onConfirm={confirm}
    />
  );
}
