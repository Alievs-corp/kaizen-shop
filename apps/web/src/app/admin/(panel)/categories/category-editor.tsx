"use client";

import { Category2 } from "iconsax-reactjs";
import Link from "next/link";
import { useState } from "react";

import { EmptyState, ErrorState } from "@/components/admin/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetCategoriesQuery } from "@/lib/admin/api/categories";
import { describeError } from "@/lib/admin/api/errors";

import { CategoryForm } from "./category-form";

export function CategoryEditor({ id }: { id?: string }) {
  const [removed, setRemoved] = useState(false);
  const { data, error, isFetching, refetch } = useGetCategoriesQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const category = id ? data?.find((item) => item.id === id) : undefined;

  if (!data && error) return <ErrorState message={describeError(error)} onRetry={() => refetch()} />;

  if (!data || removed || (id && !category && isFetching)) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-80 lg:col-span-2" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (id && !category) {
    return (
      <EmptyState
        icon={Category2}
        title="Kateqoriya tapılmadı"
        action={
          <Button asChild variant="outline">
            <Link href="/admin/categories">Kateqoriyalara qayıt</Link>
          </Button>
        }
      />
    );
  }

  return (
    <CategoryForm
      key={category?.id ?? "new"}
      category={category ?? null}
      categories={data}
      onRemoved={() => setRemoved(true)}
    />
  );
}
