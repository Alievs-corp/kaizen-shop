"use client";

import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { FormSheet } from "@/components/admin/form-sheet";
import { ErrorState } from "@/components/admin/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useNow } from "@/hooks/use-now";
import { describeError } from "@/lib/admin/api/errors";
import {
  useChangeCertificateStatusMutation,
  useGetCertificateEntriesQuery,
  useGetCertificatePurchaseQuery,
} from "@/lib/admin/api/promotions";
import { formatDateTime } from "@/lib/admin/format";
import {
  certificateEntryLabel,
  certificateExpiryEditable,
  certificateStatus,
  type AdminCertificate,
} from "@/lib/admin/promotions";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";

import { ExpirySheet } from "./expiry-sheet";
import { PurchaseSection } from "./purchase-section";

export function CertificateSheet({
  certificate,
  canManage,
  onClose,
}: {
  certificate: AdminCertificate;
  canManage: boolean;
  onClose: () => void;
}) {
  const now = useNow();
  const [confirming, setConfirming] = useState(false);
  const [editing, setEditing] = useState(false);
  const [changeStatus] = useChangeCertificateStatusMutation();
  const { data, error, refetch } = useGetCertificateEntriesQuery(certificate.id, {
    refetchOnMountOrArgChange: true,
  });
  const { data: purchase } = useGetCertificatePurchaseQuery(certificate.id, { skip: !certificate.purchased });
  const settled = !certificate.purchased || purchase?.status === "PAID";
  const { active, amount, balance, ending, expiresAt, id, note } = certificate;
  const status = certificateStatus(certificate, now);

  async function toggle() {
    try {
      await changeStatus({ id, active: !active }).unwrap();
    } catch (failure) {
      return describeError(failure);
    }
    toast.success(active ? "Sertifikat söndürüldü." : "Sertifikat yenidən aktivdir.");
    onClose();
    return null;
  }

  if (editing) return <ExpirySheet certificate={certificate} onClose={onClose} />;

  return (
    <FormSheet
      title={`Sertifikat: ${ending}`}
      description={expiresAt ? `Son vaxt: ${formatDateTime(expiresAt)}` : "Müddətsiz"}
      onClose={onClose}
      footer={
        canManage && settled ? (
          <>
            {certificateExpiryEditable(certificate) ? (
              <Button variant="outline" onClick={() => setEditing(true)}>
                Müddəti dəyiş
              </Button>
            ) : null}
            <Button variant={active ? "destructive" : "default"} onClick={() => setConfirming(true)}>
              {active ? "Söndür" : "Yenidən aktiv et"}
            </Button>
          </>
        ) : null
      }
    >
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant={status.tone}>{status.label}</Badge>
        <span className="font-bold tabular-nums">
          Qalıq: {formatPrice(balance)} / {formatPrice(amount)}
        </span>
      </div>
      {note ? <p className="break-words whitespace-pre-line">{note}</p> : null}
      {certificate.purchased ? <PurchaseSection certificate={certificate} /> : null}
      <section className="flex flex-col gap-3">
        <h3 className="font-bold">Hərəkətlər</h3>
        {error ? <ErrorState message={describeError(error)} onRetry={() => refetch()} /> : null}
        {!data && !error ? <Skeleton className="h-10" /> : null}
        {data && !error ? (
          <ul className="divide-border flex flex-col divide-y">
            {data.map((entry) => (
              <li
                key={`${entry.createdAt}-${entry.balanceAfter}`}
                className="flex items-start justify-between gap-4 py-3 first:pt-0"
              >
                <div className="min-w-0">
                  <p className="font-bold">{certificateEntryLabel(entry)}</p>
                  <p className="text-muted-foreground text-xs tabular-nums">
                    {formatDateTime(entry.createdAt)}
                  </p>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <p className={cn("font-bold", entry.amount.startsWith("-") && "text-destructive")}>
                    {formatPrice(entry.amount)}
                  </p>
                  <p className="text-muted-foreground text-xs">Qalıq: {formatPrice(entry.balanceAfter)}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
      {confirming ? (
        <ConfirmDialog
          title={active ? `«${ending}» söndürülsün?` : `«${ending}» yenidən aktiv edilsin?`}
          description={
            active
              ? "Sahibi bu sertifikatla ödəyə bilməyəcək. Qalıq saxlanılır və onu sonra yenidən aktiv etmək olar."
              : "Sahibi qalıqdakı məbləği yenidən işlədə biləcək."
          }
          confirmLabel={active ? "Söndür" : "Aktiv et"}
          destructive={active}
          onClose={() => setConfirming(false)}
          onConfirm={toggle}
        />
      ) : null}
    </FormSheet>
  );
}
