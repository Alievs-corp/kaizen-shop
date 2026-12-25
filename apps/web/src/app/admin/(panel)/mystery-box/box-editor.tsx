"use client";

import { Box } from "iconsax-reactjs";
import Link from "next/link";
import { useState } from "react";

import { FormSkeleton } from "@/components/admin/form-skeleton";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { Button } from "@/components/ui/button";
import { describeError } from "@/lib/admin/api/errors";
import { useGetFranchisesQuery } from "@/lib/admin/api/franchises";
import { useGetMysteryBoxesQuery } from "@/lib/admin/api/mystery-boxes";

import { BoxForm } from "./box-form";

export function BoxEditor({ id }: { id?: string }) {
  const [removed, setRemoved] = useState(false);
  const { data, error, isFetching, refetch } = useGetMysteryBoxesQuery(undefined, { refetchOnMountOrArgChange: true });
  const franchises = useGetFranchisesQuery();
  const box = id ? data?.find((item) => item.id === id) : undefined;

  if (!data && error) return <ErrorState message={describeError(error)} onRetry={() => refetch()} />;
  if (!franchises.data && franchises.error) {
    return <ErrorState message={describeError(franchises.error)} onRetry={() => franchises.refetch()} />;
  }
  if (!data || !franchises.data || removed || (id && !box && isFetching)) return <FormSkeleton />;
  if (id && !box) {
    return (
      <EmptyState
        icon={Box}
        title="Qutu tapılmadı"
        action={
          <Button asChild variant="outline">
            <Link href="/admin/mystery-box">Qutulara qayıt</Link>
          </Button>
        }
      />
    );
  }

  return (
    <BoxForm
      key={box?.id ?? "new"}
      box={box ?? null}
      franchises={franchises.data}
      nextSortOrder={data.reduce((highest, item) => Math.max(highest, item.sortOrder), 0) + 1}
      onRemoved={() => setRemoved(true)}
    />
  );
}
