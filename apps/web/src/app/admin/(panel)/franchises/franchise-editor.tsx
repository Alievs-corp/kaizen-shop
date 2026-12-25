"use client";

import { MagicStar } from "iconsax-reactjs";
import Link from "next/link";
import { useState } from "react";

import { FormSkeleton } from "@/components/admin/form-skeleton";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { Button } from "@/components/ui/button";
import { describeError } from "@/lib/admin/api/errors";
import { useGetFranchisesQuery } from "@/lib/admin/api/franchises";

import { FranchiseForm } from "./franchise-form";

export function FranchiseEditor({ id }: { id?: string }) {
  const [removed, setRemoved] = useState(false);
  const { data, error, isFetching, refetch } = useGetFranchisesQuery(undefined, { refetchOnMountOrArgChange: true });
  const franchise = id ? data?.find((item) => item.id === id) : undefined;

  if (!data && error) return <ErrorState message={describeError(error)} onRetry={() => refetch()} />;
  if (!data || removed || (id && !franchise && isFetching)) return <FormSkeleton />;
  if (id && !franchise) {
    return (
      <EmptyState
        icon={MagicStar}
        title="Kainat tapılmadı"
        action={
          <Button asChild variant="outline">
            <Link href="/admin/franchises">Kainatlara qayıt</Link>
          </Button>
        }
      />
    );
  }

  return (
    <FranchiseForm
      key={franchise?.id ?? "new"}
      franchise={franchise ?? null}
      nextSortOrder={data.reduce((highest, item) => Math.max(highest, item.sortOrder), 0) + 1}
      onRemoved={() => setRemoved(true)}
    />
  );
}
