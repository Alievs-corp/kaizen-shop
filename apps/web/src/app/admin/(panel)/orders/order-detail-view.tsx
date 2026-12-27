"use client";

import { ShoppingBag } from "iconsax-reactjs";
import Link from "next/link";
import { useState } from "react";

import { FormSection } from "@/components/admin/form";
import { FormSkeleton } from "@/components/admin/form-skeleton";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { OrderStatusBadge } from "@/components/admin/status-badge";
import { useViewer } from "@/components/admin/viewer";
import { Button } from "@/components/ui/button";
import { canOpen } from "@/lib/admin/access";
import { describeError, isAdminApiError } from "@/lib/admin/api/errors";
import { useGetOrderQuery } from "@/lib/admin/api/orders";
import { formatDateTime } from "@/lib/admin/format";
import { fulfilmentLabels, orderActionLabels, orderStatusLabels, type AdminOrderStep } from "@/lib/admin/orders";
import type { Order, OrderStatus } from "@/lib/api/types";
import { formatPrice } from "@/lib/money";
import { shownDiscounts } from "@/lib/orders";

import { OrderMoney } from "./order-money";
import { OrderStatusDialog } from "./order-status-dialog";

const discountLabels = {
  campaignDiscount: "Kampaniya",
  promoDiscount: "Promo kod",
  bonusesUsed: "Bonus",
  certificateUsed: "Sertifikat",
} as const;

function Items({ order }: { order: Order }) {
  const amounts = [
    ["Məhsullar", formatPrice(order.subtotal)],
    ...shownDiscounts(order).map(({ key, amount }) => [
      key === "promoDiscount" && order.promoCode ? `Promo kod ${order.promoCode}` : discountLabels[key],
      `-${formatPrice(amount)}`,
    ]),
    ...(order.fulfilment === "DELIVERY" ? [["Çatdırılma", formatPrice(order.deliveryFee)]] : []),
  ];
  return (
    <FormSection title="Məhsullar">
      <ul className="divide-border flex flex-col divide-y">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-start justify-between gap-4 py-3 first:pt-0">
            <span className="flex min-w-0 flex-col">
              <span className="font-bold break-words">{item.name}</span>
              <span className="text-muted-foreground">
                {[item.variantName, `${item.quantity} ədəd x ${formatPrice(item.unitPrice)}`]
                  .filter(Boolean)
                  .join(", ")}
              </span>
            </span>
            <span className="font-bold whitespace-nowrap tabular-nums">{formatPrice(item.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <dl className="border-border flex flex-col gap-1 border-t pt-3">
        {amounts.map(([label, amount]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="whitespace-nowrap tabular-nums">{amount}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-4 text-base font-bold">
          <dt>Kartla ödənilən</dt>
          <dd className="whitespace-nowrap tabular-nums">{formatPrice(order.total)}</dd>
        </div>
      </dl>
    </FormSection>
  );
}

function Steps({ steps }: { steps: AdminOrderStep[] }) {
  return (
    <FormSection title="Gedişat">
      <ol className="divide-border flex flex-col divide-y">
        {steps.map((step, index) => (
          <li key={`${step.at}-${index}`} className="flex flex-col gap-0.5 py-3 first:pt-0 last:pb-0">
            <span className="font-bold">{orderStatusLabels[step.status]}</span>
            {step.note ? <span className="break-words">{step.note}</span> : null}
            <span className="text-muted-foreground text-xs">
              {[step.actorName ?? "Avtomatik", formatDateTime(step.at)].join(", ")}
            </span>
          </li>
        ))}
      </ol>
    </FormSection>
  );
}

function Recipient({ order, userId }: { order: Order; userId: string }) {
  const viewer = useViewer();
  const place = order.branch
    ? `${order.branch.name}, ${order.branch.address}`
    : order.delivery
      ? `${order.delivery.zone}: ${order.delivery.city}, ${order.delivery.line}`
      : "";
  const facts = [
    ["Alıcı", order.contactName],
    ["Telefon", order.contactPhone],
    [fulfilmentLabels[order.fulfilment], place],
    ...(order.delivery?.note ? [["Kuryer üçün qeyd", order.delivery.note]] : []),
    ["Sifariş verilib", formatDateTime(order.createdAt)],
    ...(order.reservedUntil ? [["Məhsul saxlanılır", `${formatDateTime(order.reservedUntil)} tarixinədək`]] : []),
  ];
  return (
    <FormSection title="Alıcı">
      <dl className="flex flex-col gap-3">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted-foreground text-xs">{label}</dt>
            <dd className="font-bold break-words">{value}</dd>
          </div>
        ))}
      </dl>
      {canOpen(viewer, "/admin/customers") ? (
        <Button asChild variant="outline" className="self-start">
          <Link href={`/admin/customers/${userId}`}>Müştərinin profili</Link>
        </Button>
      ) : null}
    </FormSection>
  );
}

export function OrderDetailView({ id }: { id: string }) {
  const { data, error, refetch } = useGetOrderQuery(id, {
    refetchOnMountOrArgChange: true,
    pollingInterval: 30_000,
    skipPollingIfUnfocused: true,
  });
  const [changing, setChanging] = useState<OrderStatus | null>(null);

  const back = (
    <Button asChild variant="outline">
      <Link href="/admin/orders">Siyahıya qayıt</Link>
    </Button>
  );

  if (error && !data) {
    if (isAdminApiError(error) && (error.status === 404 || error.status === 400)) {
      return <EmptyState icon={ShoppingBag} title="Sifariş tapılmadı" action={back} />;
    }
    return <ErrorState message={describeError(error)} onRetry={() => refetch()} />;
  }
  if (!data) return <FormSkeleton />;

  const { order, next } = data;
  return (
    <>
      <PageHeader
        title={`Sifariş №${order.number}`}
        description={`${order.contactName}, ${formatPrice(order.total)}`}
        actions={back}
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <OrderStatusBadge status={order.status} />
        {next.map((status) => (
          <Button
            key={status}
            size="sm"
            variant={status === "CANCELLED" ? "outline" : "default"}
            className={status === "CANCELLED" ? "text-destructive" : undefined}
            onClick={() => setChanging(status)}
          >
            {orderActionLabels[status] ?? orderStatusLabels[status]}
          </Button>
        ))}
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
          <Items order={order} />
          <OrderMoney order={order} />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <Recipient order={order} userId={data.userId} />
          <Steps steps={data.steps} />
        </div>
      </div>
      {changing ? (
        <OrderStatusDialog order={order} status={changing} onClose={() => setChanging(null)} />
      ) : null}
    </>
  );
}
