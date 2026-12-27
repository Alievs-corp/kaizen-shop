"use client";

import { useState } from "react";
import { toast } from "sonner";

import { FormAlert, TextField, useZodForm } from "@/components/admin/form";
import { FormSheet } from "@/components/admin/form-sheet";
import { SellerError } from "@/components/admin/seller-error";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetSellerProductQuery, useUpdateSellerStockMutation } from "@/lib/admin/api/seller-area";
import { showSaveError } from "@/lib/admin/save-errors";
import {
  describeSellerError,
  isSellerInactive,
  isStockField,
  restoreStockIndexes,
  stockChanges,
  stockFormSchema,
  stockValues,
  type SellerProduct,
} from "@/lib/admin/seller-area";

const description = "Hazırda satışa hazır olan sayı yazın. Sifariş verilən məhsul stokdan özü çıxılır.";

function StockForm({ product, onClose }: { product: SellerProduct; onClose: () => void }) {
  const [opened] = useState(product);
  const [formError, setFormError] = useState<string | null>(null);
  const [updateStock] = useUpdateSellerStockMutation();
  const form = useZodForm(stockFormSchema, { defaultValues: stockValues(opened) });
  const { isDirty, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const { indexes, body } = stockChanges(opened, values);
    if (body.variants.length === 0) return onClose();
    try {
      await updateStock({ id: opened.id, body }).unwrap();
      toast.success("Stok yeniləndi.");
      onClose();
    } catch (error) {
      setFormError(
        isSellerInactive(error)
          ? describeSellerError(error)
          : showSaveError(restoreStockIndexes(error, indexes), form.setError, isStockField),
      );
    }
  });

  return (
    <FormSheet
      title={opened.name.az}
      description={description}
      dirty={isDirty}
      busy={isSubmitting}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Ləğv et
          </Button>
          <Button type="submit" form="stock-form" disabled={isSubmitting}>
            {isSubmitting ? "Saxlanılır" : "Yadda saxla"}
          </Button>
        </>
      }
    >
      <form id="stock-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormAlert message={formError} />
        {opened.variants.map((variant, index) => (
          <TextField
            key={variant.id}
            control={form.control}
            name={`variants.${index}.stock`}
            label={variant.name.az || "Stok"}
            hint={`SKU: ${variant.sku}${variant.active ? "" : ". Bu variant satışda deyil."}`}
            required
            inputMode="numeric"
          />
        ))}
      </form>
    </FormSheet>
  );
}

export function StockSheet({ id, name, onClose }: { id: string; name: string; onClose: () => void }) {
  const { currentData, error, refetch } = useGetSellerProductQuery(id, { refetchOnMountOrArgChange: true });

  if (currentData) return <StockForm product={currentData} onClose={onClose} />;
  return (
    <FormSheet title={name} description={description} onClose={onClose}>
      {error ? <SellerError error={error} onRetry={() => refetch()} /> : <Skeleton className="h-16" />}
    </FormSheet>
  );
}
