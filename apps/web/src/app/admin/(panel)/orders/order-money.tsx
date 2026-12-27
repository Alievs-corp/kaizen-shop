"use client";

import { useState } from "react";

import { FormSection } from "@/components/admin/form";
import { ErrorState } from "@/components/admin/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { describeError } from "@/lib/admin/api/errors";
import { useGetOrderPaymentsQuery } from "@/lib/admin/api/orders";
import { formatDateTime } from "@/lib/admin/format";
import {
  awaitsProvider,
  paymentStatusLabels,
  refundStatusLabels,
  type AdminPayment,
  type AdminRefund,
} from "@/lib/admin/orders";
import type { Order } from "@/lib/api/types";
import { comparePrices, formatPrice } from "@/lib/money";

import { RefundSheet } from "./refund-sheet";

const paymentTones = {
  STARTING: "warning",
  PENDING: "warning",
  PAID: "success",
  FAILED: "neutral",
  RETURNED: "neutral",
  REVIEW: "danger",
} as const;

const refundTones = { PENDING: "warning", SENDING: "warning", DONE: "success", FAILED: "danger" } as const;

function PaymentLine({ payment }: { payment: AdminPayment }) {
  return (
    <li className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
      <span className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold tabular-nums">{formatPrice(payment.amount)}</span>
        <Badge variant={paymentTones[payment.status]}>{paymentStatusLabels[payment.status]}</Badge>
      </span>
      <span className="text-muted-foreground text-xs">
        {formatDateTime(payment.paidAt ?? payment.createdAt)}
      </span>
      {payment.reference ? (
        <span className="text-muted-foreground text-xs break-all">{`Payriff: ${payment.reference}`}</span>
      ) : null}
    </li>
  );
}

function RefundLine({ refund }: { refund: AdminRefund }) {
  const parts = [
    ["Karta", refund.money],
    ["Bonus", refund.bonuses],
    ["Sertifikat", refund.certificate],
  ] as const;
  return (
    <li className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
      <span className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold tabular-nums">
          {parts
            .filter(([, amount]) => comparePrices(amount, "0") > 0)
            .map(([label, amount]) => `${label}: ${formatPrice(amount)}`)
            .join(", ")}
        </span>
        <Badge variant={refundTones[refund.status]}>{refundStatusLabels[refund.status]}</Badge>
      </span>
      <span className="break-words">{refund.reason}</span>
      {refund.problem ? <span className="text-destructive break-words">{refund.problem}</span> : null}
      <span className="text-muted-foreground text-xs">
        {[refund.actorName ?? "Avtomatik", formatDateTime(refund.createdAt)].join(", ")}
      </span>
    </li>
  );
}

export function OrderMoney({ order }: { order: Order }) {
  const [waiting, setWaiting] = useState(false);
  const [refunding, setRefunding] = useState(false);
  const { data, error, refetch } = useGetOrderPaymentsQuery(order.id, {
    refetchOnMountOrArgChange: true,
    pollingInterval: waiting ? 10_000 : 0,
  });
  const pending = data ? awaitsProvider(data) : false;
  if (pending !== waiting) setWaiting(pending);

  if (error) return <ErrorState message={describeError(error)} onRetry={() => refetch()} />;
  if (!data) return <Skeleton className="h-40 w-full" />;

  return (
    <>
      <FormSection title="Ödənişlər">
        {data.payments.length === 0 ? (
          <p className="text-muted-foreground">Kartla ödəniş yoxdur.</p>
        ) : (
          <ul className="divide-border flex flex-col divide-y">
            {data.payments.map((payment) => (
              <PaymentLine key={payment.id} payment={payment} />
            ))}
          </ul>
        )}
      </FormSection>
      <FormSection title="Geri qaytarmalar">
        {data.refunds.length === 0 ? (
          <p className="text-muted-foreground">Geri qaytarma olmayıb.</p>
        ) : (
          <ul className="divide-border flex flex-col divide-y">
            {data.refunds.map((refund) => (
              <RefundLine key={refund.id} refund={refund} />
            ))}
          </ul>
        )}
        {data.refundable.open ? (
          <Button variant="outline" className="self-start" onClick={() => setRefunding(true)}>
            Pulu qaytar
          </Button>
        ) : null}
      </FormSection>
      {refunding ? (
        <RefundSheet order={order} refundable={data.refundable} onClose={() => setRefunding(false)} />
      ) : null}
    </>
  );
}
