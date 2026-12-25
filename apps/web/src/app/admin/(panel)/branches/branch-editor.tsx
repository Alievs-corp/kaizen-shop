"use client";

import { Building } from "iconsax-reactjs";
import Link from "next/link";
import { useState } from "react";

import { FormSkeleton } from "@/components/admin/form-skeleton";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { Button } from "@/components/ui/button";
import { useGetBranchesQuery } from "@/lib/admin/api/branches";
import { describeError } from "@/lib/admin/api/errors";

import { BranchForm } from "./branch-form";

export function BranchEditor({ id }: { id?: string }) {
  const [removed, setRemoved] = useState(false);
  const { data, error, isFetching, refetch } = useGetBranchesQuery(undefined, { refetchOnMountOrArgChange: true });
  const branch = id ? data?.find((item) => item.id === id) : undefined;

  if (!data && error) return <ErrorState message={describeError(error)} onRetry={() => refetch()} />;
  if (!data || removed || (id && !branch && isFetching)) return <FormSkeleton />;
  if (id && !branch) {
    return (
      <EmptyState
        icon={Building}
        title="Filial tapılmadı"
        action={
          <Button asChild variant="outline">
            <Link href="/admin/branches">Filiallara qayıt</Link>
          </Button>
        }
      />
    );
  }

  return (
    <BranchForm
      key={branch?.id ?? "new"}
      branch={branch ?? null}
      nextSortOrder={data.reduce((highest, item) => Math.max(highest, item.sortOrder), 0) + 1}
      onRemoved={() => setRemoved(true)}
    />
  );
}
