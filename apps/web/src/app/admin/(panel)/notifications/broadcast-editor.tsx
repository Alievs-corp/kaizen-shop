"use client";

import { NotificationBing } from "iconsax-reactjs";
import Link from "next/link";
import { useState } from "react";

import { FormSkeleton } from "@/components/admin/form-skeleton";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { Button } from "@/components/ui/button";
import { useGetBroadcastQuery } from "@/lib/admin/api/broadcasts";
import { describeError, isAdminApiError } from "@/lib/admin/api/errors";

import { BroadcastForm } from "./broadcast-form";
import { BroadcastReport } from "./broadcast-report";

export function BroadcastEditor({ id }: { id: string }) {
  const [removed, setRemoved] = useState(false);
  const [watching, setWatching] = useState(false);
  const { data, error, refetch } = useGetBroadcastQuery(id, {
    skip: removed,
    pollingInterval: watching ? 3_000 : 0,
    skipPollingIfUnfocused: true,
    refetchOnMountOrArgChange: true,
  });
  const sending = data?.status === "SENDING";
  if (sending !== watching) setWatching(sending);

  if (removed) return <FormSkeleton />;
  if (!data) {
    if (!error) return <FormSkeleton />;
    if (isAdminApiError(error) && (error.status === 404 || error.status === 400)) {
      return (
        <EmptyState
          icon={NotificationBing}
          title="Bildiriş tapılmadı"
          action={
            <Button asChild variant="outline">
              <Link href="/admin/notifications">Bildirişlərə qayıt</Link>
            </Button>
          }
        />
      );
    }
    return <ErrorState message={describeError(error)} onRetry={() => refetch()} />;
  }
  if (data.status === "DRAFT") return <BroadcastForm broadcast={data} onRemoved={() => setRemoved(true)} />;
  return <BroadcastReport broadcast={data} />;
}
