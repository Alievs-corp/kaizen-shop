"use client";

import { Box1 } from "iconsax-reactjs";
import Link from "next/link";

import { FormSkeleton } from "@/components/admin/form-skeleton";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { Button } from "@/components/ui/button";
import { useGetCategoriesQuery } from "@/lib/admin/api/categories";
import { describeError, isAdminApiError } from "@/lib/admin/api/errors";
import { useGetFranchisesQuery } from "@/lib/admin/api/franchises";
import { useGetProductQuery } from "@/lib/admin/api/products";

import { ProductForm } from "./product-form";

export function ProductEditor({ id }: { id?: string }) {
  const categories = useGetCategoriesQuery();
  const franchises = useGetFranchisesQuery();
  const product = useGetProductQuery(id ?? "", { skip: !id });

  if (id && !product.data && isAdminApiError(product.error) && [400, 404].includes(product.error.status)) {
    return (
      <EmptyState
        icon={Box1}
        title="Məhsul tapılmadı"
        action={
          <Button asChild variant="outline">
            <Link href="/admin/products">Məhsullara qayıt</Link>
          </Button>
        }
      />
    );
  }

  const failed = [categories, franchises, product].find((query) => query.error && !query.data);
  if (failed) return <ErrorState message={describeError(failed.error)} onRetry={() => failed.refetch()} />;
  if (!categories.data || !franchises.data || (id && !product.data)) return <FormSkeleton />;

  return (
    <ProductForm
      key={id ?? "new"}
      product={product.data ?? null}
      categories={categories.data}
      franchises={franchises.data}
    />
  );
}
