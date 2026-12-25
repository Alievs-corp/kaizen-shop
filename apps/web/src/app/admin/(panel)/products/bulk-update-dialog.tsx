"use client";

import { useState } from "react";
import { useWatch } from "react-hook-form";
import { toast } from "sonner";

import { FormAlert, FormField, TextField, useZodForm } from "@/components/admin/form";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { describeError, isAdminApiError } from "@/lib/admin/api/errors";
import { useUpdateProductsMutation } from "@/lib/admin/api/products";
import { bulkFieldPath, bulkFormSchema, bulkPayload, priceModes, stockModes } from "@/lib/admin/bulk";
import { translateServerMessage } from "@/lib/admin/fields";

export function BulkUpdateDialog({
  productIds,
  onClose,
  onDone,
}: {
  productIds: readonly string[];
  onClose: () => void;
  onDone: () => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const [updateProducts] = useUpdateProductsMutation();
  const form = useZodForm(bulkFormSchema, {
    defaultValues: { priceMode: "KEEP", priceValue: "", stockMode: "KEEP", stockValue: "" },
  });
  const { isSubmitting } = form.formState;
  const [priceMode, stockMode] = useWatch({ control: form.control, name: ["priceMode", "stockMode"] });

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const result = await updateProducts(bulkPayload(productIds, values)).unwrap();
      toast.success(`Yeniləndi: ${result.productCount} məhsul, ${result.variantCount} variant.`);
      onDone();
    } catch (error) {
      const fields = isAdminApiError(error) ? Object.entries(error.fields) : [];
      for (const [key, message] of fields) {
        const path = bulkFieldPath(key);
        if (path) form.setError(path, { type: "server", message: translateServerMessage(message) });
      }
      setFormError(fields.length > 0 ? "Heç bir məhsul dəyişdirilmədi." : describeError(error));
    }
  });

  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open && !isSubmitting) onClose();
      }}
    >
      <AlertDialogContent>
        <AlertDialogTitle>Qiymət və stoku yenilə</AlertDialogTitle>
        <AlertDialogDescription>
          Seçilmiş məhsul sayı: {productIds.length}. Dəyişiklik onların bütün variantlarına tətbiq olunur. Köhnə qiymət
          yeni qiymətdən yüksək qalmasa, silinir.
        </AlertDialogDescription>
        <form id="bulk-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <FormAlert message={formError} />
          <div className="grid items-start gap-3 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="priceMode"
              label="Qiymət"
              render={({ field, id, invalid, describedBy }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id={id} className="w-full" aria-invalid={invalid} aria-describedby={describedBy}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(priceModes).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {priceMode === "KEEP" ? null : (
              <TextField
                control={form.control}
                name="priceValue"
                label={priceMode === "SET" ? "Yeni qiymət (₼)" : "Faiz (%)"}
                required
                inputMode="decimal"
              />
            )}
          </div>
          <div className="grid items-start gap-3 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="stockMode"
              label="Stok"
              render={({ field, id, invalid, describedBy }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id={id} className="w-full" aria-invalid={invalid} aria-describedby={describedBy}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(stockModes).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {stockMode === "KEEP" ? null : (
              <TextField
                control={form.control}
                name="stockValue"
                label={stockMode === "SET" ? "Hər variantın sayı" : "Fərq"}
                hint={stockMode === "ADD" ? "Azaltmaq üçün mənfi ədəd yazın." : undefined}
                required
              />
            )}
          </div>
        </form>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isSubmitting}>Ləğv et</AlertDialogCancel>
          <Button type="submit" form="bulk-form" disabled={isSubmitting}>
            {isSubmitting ? "Yenilənir" : "Tətbiq et"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
