"use client";

import { MessageQuestion } from "iconsax-reactjs";
import Link from "next/link";
import { useState } from "react";

import { FormSkeleton } from "@/components/admin/form-skeleton";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { Button } from "@/components/ui/button";
import { describeError } from "@/lib/admin/api/errors";
import { useGetFaqQuery } from "@/lib/admin/api/faq";

import { FaqForm } from "./faq-form";

export function FaqEditor({ id }: { id?: string }) {
  const [removed, setRemoved] = useState(false);
  const { data, error, isFetching, refetch } = useGetFaqQuery(undefined, { refetchOnMountOrArgChange: true });
  const entry = id ? data?.find((item) => item.id === id) : undefined;

  if (!data && error) return <ErrorState message={describeError(error)} onRetry={() => refetch()} />;
  if (!data || removed || (id && !entry && isFetching)) return <FormSkeleton />;
  if (id && !entry) {
    return (
      <EmptyState
        icon={MessageQuestion}
        title="Sual tapılmadı"
        action={
          <Button asChild variant="outline">
            <Link href="/admin/faq">Suallara qayıt</Link>
          </Button>
        }
      />
    );
  }

  return (
    <FaqForm
      key={entry?.id ?? "new"}
      entry={entry ?? null}
      nextSortOrder={data.reduce((highest, item) => Math.max(highest, item.sortOrder), 0) + 1}
      onRemoved={() => setRemoved(true)}
    />
  );
}
