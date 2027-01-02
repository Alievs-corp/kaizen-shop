"use client";

import { useState } from "react";
import { toast } from "sonner";

import { FormAlert, TextField, useZodForm } from "@/components/admin/form";
import { ErrorState } from "@/components/admin/states";
import { useViewer } from "@/components/admin/viewer";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useNow } from "@/hooks/use-now";
import { describeError } from "@/lib/admin/api/errors";
import { useGetCertificatePurchaseQuery, useRefundCertificateMutation } from "@/lib/admin/api/promotions";
import { certificateRefundSchema, refundHint, type CertificateBuy } from "@/lib/admin/certificate-sales";
import { formatDateTime } from "@/lib/admin/format";
import { refundOutcome, refundStatusLabels } from "@/lib/admin/orders";
import type { AdminCertificate } from "@/lib/admin/promotions";
import { showSaveError } from "@/lib/admin/save-errors";
import { formatPrice } from "@/lib/money";

function RefundForm({ certificate, until, onDone }: { certificate: AdminCertificate; until: string; onDone: () => void }) {
  const [requestId] = useState(() => crypto.randomUUID());
  const [formError, setFormError] = useState<string | null>(null);
  const [refund] = useRefundCertificateMutation();
  const form = useZodForm(certificateRefundSchema, { defaultValues: { reason: "" } });
  const { isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async ({ reason }) => {
    setFormError(null);
    try {
      const outcome = refundOutcome(await refund({ id: certificate.id, body: { requestId, reason } }).unwrap(), requestId);
      if (outcome.ok) toast.success(outcome.text);
      else toast.warning(outcome.text, { duration: 10_000 });
      onDone();
    } catch (error) {
      setFormError(showSaveError(error, form.setError, (path) => path === "reason"));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="border-border flex flex-col gap-3 rounded-lg border p-4">
      <p>
        {formatPrice(certificate.amount)} müştərinin kartına qayıdacaq və sertifikat həmişəlik söndürüləcək. Son vaxt:{" "}
        {formatDateTime(until)}.
      </p>
      <FormAlert message={formError} />
      <TextField
        control={form.control}
        name="reason"
        label="Səbəb"
        hint="Audit jurnalına yazılır."
        required
        autoComplete="off"
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="destructive" disabled={isSubmitting}>
          {isSubmitting ? "Göndərilir" : "Pulu karta qaytar"}
        </Button>
        <Button type="button" variant="outline" onClick={onDone} disabled={isSubmitting}>
          İmtina
        </Button>
      </div>
    </form>
  );
}

function Details({ purchase, certificate }: { purchase: CertificateBuy; certificate: AdminCertificate }) {
  const viewer = useViewer();
  const now = useNow();
  const [asking, setAsking] = useState(false);
  const canRefund = viewer.role === "ADMIN" || viewer.permissions.includes("ORDERS");
  const hint = refundHint(purchase, certificate, now);
  return (
    <>
      <dl className="grid gap-3 sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground text-xs">Alıcı</dt>
          <dd className="font-bold break-words">{purchase.buyerName || purchase.buyerPhone || purchase.buyerEmail}</dd>
          {purchase.buyerName ? <dd>{purchase.buyerPhone || purchase.buyerEmail}</dd> : null}
        </div>
        <div>
          <dt className="text-muted-foreground text-xs">Ödənilib</dt>
          <dd className="font-bold tabular-nums">{formatDateTime(purchase.paidAt)}</dd>
        </div>
      </dl>
      {purchase.refunds.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {purchase.refunds.map((refund) => (
            <li key={refund.id} className="border-border rounded-lg border p-3">
              <p className="font-bold">
                {formatPrice(refund.money)}: {refundStatusLabels[refund.status]}
              </p>
              <p className="text-muted-foreground text-xs">
                {[formatDateTime(refund.createdAt), refund.actorName].filter(Boolean).join(", ")}
              </p>
              {refund.kind === "UNUSED_PAYMENT" ? (
                <p>Artıq ödəniş avtomatik qaytarılıb.</p>
              ) : (
                <p className="break-words">{refund.reason}</p>
              )}
              {refund.problem ? <p className="text-destructive break-words">{refund.problem}</p> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {hint ? <p className="text-muted-foreground">{hint}</p> : null}
      {purchase.refundable && canRefund && !asking ? (
        <Button variant="outline" className="self-start" onClick={() => setAsking(true)}>
          Pulu qaytar
        </Button>
      ) : null}
      {purchase.refundable && asking ? (
        <RefundForm certificate={certificate} until={purchase.refundableUntil} onDone={() => setAsking(false)} />
      ) : null}
    </>
  );
}

export function PurchaseSection({ certificate }: { certificate: AdminCertificate }) {
  const { data, error, refetch } = useGetCertificatePurchaseQuery(certificate.id, { refetchOnMountOrArgChange: true });
  return (
    <section className="flex flex-col gap-3">
      <h3 className="font-bold">Onlayn alış</h3>
      {error ? <ErrorState message={describeError(error)} onRetry={() => refetch()} /> : null}
      {data === undefined && !error ? <Skeleton className="h-16" /> : null}
      {data && !error ? <Details purchase={data} certificate={certificate} /> : null}
    </section>
  );
}
