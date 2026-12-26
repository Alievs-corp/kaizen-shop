"use client";

import { UserSquare } from "iconsax-reactjs";
import Link from "next/link";

import { FormSkeleton } from "@/components/admin/form-skeleton";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { useViewer } from "@/components/admin/viewer";
import { Button } from "@/components/ui/button";
import { describeError, isAdminApiError } from "@/lib/admin/api/errors";
import { useGetStaffMemberQuery } from "@/lib/admin/api/staff";

import { StaffForm } from "./staff-form";

export function StaffEditor({ id }: { id: string }) {
  const viewer = useViewer();
  const { data, error, refetch } = useGetStaffMemberQuery(id, { refetchOnMountOrArgChange: true });

  if (!data && error) {
    if (isAdminApiError(error) && (error.status === 404 || error.status === 400)) {
      return (
        <EmptyState
          icon={UserSquare}
          title="Əməkdaş tapılmadı"
          action={
            <Button asChild variant="outline">
              <Link href="/admin/staff">Siyahıya qayıt</Link>
            </Button>
          }
        />
      );
    }
    return <ErrorState message={describeError(error)} onRetry={() => refetch()} />;
  }
  if (!data) return <FormSkeleton />;
  return <StaffForm key={data.id} member={data} own={data.id === viewer.id} />;
}
