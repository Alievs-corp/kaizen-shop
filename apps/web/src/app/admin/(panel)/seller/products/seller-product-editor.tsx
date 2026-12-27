"use client";

import { Box1 } from "iconsax-reactjs";
import Link from "next/link";

import { FormSkeleton } from "@/components/admin/form-skeleton";
import { SellerError } from "@/components/admin/seller-error";
import { EmptyState } from "@/components/admin/states";
import { Button } from "@/components/ui/button";
import { isAdminApiError } from "@/lib/admin/api/errors";
import {
  useGetPublicCategoriesQuery,
  useGetPublicFranchisesQuery,
  useGetSellerProductQuery,
  useGetSellerProfileQuery,
} from "@/lib/admin/api/seller-area";
import { isSellerInactive } from "@/lib/admin/seller-area";

import { SellerProductForm } from "./seller-product-form";

export function SellerProductEditor({ id }: { id?: string }) {
  const profile = useGetSellerProfileQuery(undefined, { refetchOnMountOrArgChange: true });
  const categories = useGetPublicCategoriesQuery();
  const franchises = useGetPublicFranchisesQuery();
  const product = useGetSellerProductQuery(id ?? "", { skip: !id });

  if (id && !product.data && isAdminApiError(product.error) && [400, 404].includes(product.error.status)) {
    return (
      <EmptyState
        icon={Box1}
        title="Məhsul tapılmadı"
        action={
          <Button asChild variant="outline">
            <Link href="/admin/seller/products">Məhsullarıma qayıt</Link>
          </Button>
        }
      />
    );
  }

  const failed = [profile, product, categories, franchises].find(
    (query) => query.error && (!query.data || isSellerInactive(query.error)),
  );
  if (failed) return <SellerError error={failed.error} onRetry={() => failed.refetch()} />;
  if (!profile.data || !categories.data || !franchises.data || (id && !product.data)) return <FormSkeleton />;

  return (
    <SellerProductForm
      key={id ?? "new"}
      product={product.data ?? null}
      categories={categories.data}
      franchises={franchises.data}
    />
  );
}
