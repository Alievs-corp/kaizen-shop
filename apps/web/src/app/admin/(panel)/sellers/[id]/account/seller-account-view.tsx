"use client";

import { Shop } from "iconsax-reactjs";
import Link from "next/link";

import { FormSkeleton } from "@/components/admin/form-skeleton";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { Button } from "@/components/ui/button";
import { describeError, isAdminApiError } from "@/lib/admin/api/errors";
import { useGetSellerQuery } from "@/lib/admin/api/sellers";

import { SellerMoney } from "../../seller-money";

export function SellerAccountView({ id }: { id: string }) {
  const { data, error, refetch } = useGetSellerQuery(id, { refetchOnMountOrArgChange: true });

  if (data) {
    return (
      <>
        <PageHeader
          title={`${data.name}: hesablaşma`}
          description="Satışlar, komissiya və satıcıya köçürülən pul."
          actions={
            <Button asChild variant="outline">
              <Link href={`/admin/sellers/${encodeURIComponent(id)}`}>Satıcıya qayıt</Link>
            </Button>
          }
        />
        <SellerMoney sellerId={id} />
      </>
    );
  }
  if (isAdminApiError(error) && (error.status === 404 || error.status === 400)) {
    return <EmptyState icon={Shop} title="Satıcı tapılmadı" />;
  }
  return error ? <ErrorState message={describeError(error)} onRetry={() => refetch()} /> : <FormSkeleton />;
}
