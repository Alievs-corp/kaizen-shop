"use client";

import Link from "next/link";
import { useState } from "react";

import { FormSection } from "@/components/admin/form";
import { ErrorState } from "@/components/admin/states";
import { OrderStatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { describeError } from "@/lib/admin/api/errors";
import { useGetOrdersQuery } from "@/lib/admin/api/orders";
import { formatDateTime } from "@/lib/admin/format";
import { formatPrice } from "@/lib/money";

const pageSize = 10;

export function CustomerOrders({ userId }: { userId: string }) {
  const [page, setPage] = useState(0);
  const { data, error, isFetching, refetch } = useGetOrdersQuery(
    { q: "", status: "", fulfilment: "", branchId: "", from: "", to: "", userId, sort: null, page, size: pageSize },
    { refetchOnMountOrArgChange: true },
  );

  if (error) return <ErrorState message={describeError(error)} onRetry={() => refetch()} />;
  if (!data) return <Skeleton className="h-32 w-full" />;

  return (
    <FormSection title={`Sifarişlər (${data.totalElements})`}>
      {data.totalElements === 0 ? (
        <p className="text-muted-foreground">Müştəri hələ sifariş verməyib.</p>
      ) : (
        <ul className="divide-border flex flex-col divide-y">
          {data.content.map((order) => (
            <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0">
              <span className="flex flex-col">
                <Link href={`/admin/orders/${order.id}`} className="font-bold underline-offset-4 hover:underline">
                  {`№${order.number}`}
                </Link>
                <span className="text-muted-foreground text-xs">{formatDateTime(order.createdAt)}</span>
              </span>
              <span className="flex items-center gap-3">
                <span className="tabular-nums">{formatPrice(order.total)}</span>
                <OrderStatusBadge status={order.status} />
              </span>
            </li>
          ))}
        </ul>
      )}
      {data.totalPages > 1 ? (
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page === 0 || isFetching} onClick={() => setPage(page - 1)}>
            Əvvəlki
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page + 1 >= data.totalPages || isFetching}
            onClick={() => setPage(page + 1)}
          >
            Növbəti
          </Button>
        </div>
      ) : null}
    </FormSection>
  );
}
