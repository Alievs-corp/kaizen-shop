"use client";

import { Add, Trash } from "iconsax-reactjs";
import { useState } from "react";
import { useFieldArray, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { FormAlert, TextField, useZodForm } from "@/components/admin/form";
import { FormSheet } from "@/components/admin/form-sheet";
import { SwitchField } from "@/components/admin/record-form";
import { ErrorState } from "@/components/admin/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { fieldOf } from "@/lib/admin/activity";
import { describeError } from "@/lib/admin/api/errors";
import { useGetCertificateSalesQuery, useUpdateCertificateSalesMutation } from "@/lib/admin/api/promotions";
import {
  certificateSalesPayload,
  certificateSalesSchema,
  certificateSalesValues,
  maxSaleAmounts,
  type CertificateSales,
} from "@/lib/admin/certificate-sales";
import { showSaveError } from "@/lib/admin/save-errors";

const title = "Onlayn satış";
const description = "Müştəri saytda yalnız bu məbləğləri ala bilir. Dəyişiklik satılmış sertifikatlara təsir etmir.";

function SalesForm({ sales, onClose }: { sales: CertificateSales; onClose: () => void }) {
  const [formError, setFormError] = useState<string | null>(null);
  const [update] = useUpdateCertificateSalesMutation();
  const form = useZodForm(certificateSalesSchema, { defaultValues: certificateSalesValues(sales) });
  const { control } = form;
  const { isDirty, isSubmitting } = form.formState;
  const unlimited = useWatch({ control, name: "unlimited" });
  const { fields, append, remove } = useFieldArray({ control, name: "amounts" });

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const saved = await update(certificateSalesPayload(values)).unwrap();
      toast.success(saved.amounts.length > 0 ? "Onlayn satış yadda saxlanıldı." : "Onlayn satış bağlıdır.");
      onClose();
    } catch (error) {
      setFormError(showSaveError(error, form.setError, fieldOf(values)));
    }
  });

  return (
    <FormSheet
      title={title}
      description={description}
      dirty={isDirty}
      busy={isSubmitting}
      onClose={onClose}
      footer={
        <Button type="submit" form="certificate-sales-form" disabled={isSubmitting}>
          {isSubmitting ? "Saxlanılır" : "Yadda saxla"}
        </Button>
      }
    >
      <form id="certificate-sales-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormAlert message={formError} />
        {sales.ready ? null : (
          <p role="status" className="border-border bg-muted rounded-lg border p-3">
            Serverdə sertifikat kodlarını qoruyan açar (CERTIFICATE_SECRET) qoyulmayıb. O qoyulana qədər saytda sertifikat
            satılmır.
          </p>
        )}
        <fieldset className="flex min-w-0 flex-col gap-3">
          <legend className="mb-2 font-bold">Məbləğlər</legend>
          {fields.length === 0 ? (
            <p className="text-muted-foreground">Məbləğ yoxdur, onlayn satış bağlıdır.</p>
          ) : null}
          {fields.map((field, index) => (
            <div key={field.id} className="flex items-start gap-2">
              <TextField
                control={control}
                name={`amounts.${index}.value`}
                label={`${index + 1}-ci məbləğ (₼)`}
                inputMode="decimal"
                autoComplete="off"
                className="flex-1"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-destructive mt-5"
                aria-label={`${index + 1}-ci məbləği sil`}
                onClick={() => remove(index)}
              >
                <Trash />
              </Button>
            </div>
          ))}
          {fields.length < maxSaleAmounts ? (
            <Button type="button" variant="outline" className="self-start" onClick={() => append({ value: "" })}>
              <Add />
              Məbləğ əlavə et
            </Button>
          ) : null}
        </fieldset>
        <SwitchField
          control={control}
          name="unlimited"
          label="Müddətsiz"
          hint="Sertifikatın vaxtı bitmir. Müddət qoymaq üçün söndürün."
        />
        {unlimited ? null : (
          <TextField
            control={control}
            name="validMonths"
            label="Neçə ay etibarlıdır"
            hint="Alındığı gündən hesablanır, 1 ilə 60 ay arasında."
            required
            inputMode="numeric"
            className="max-w-60"
          />
        )}
      </form>
    </FormSheet>
  );
}

export function SalesSheet({ onClose }: { onClose: () => void }) {
  const { data, error, isFetching, refetch } = useGetCertificateSalesQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const [opened, setOpened] = useState(false);
  const ready = data !== undefined && (opened || !isFetching);
  if (ready && !opened) setOpened(true);
  if (ready) return <SalesForm sales={data} onClose={onClose} />;
  return (
    <FormSheet title={title} description={description} onClose={onClose}>
      {error ? (
        <ErrorState message={describeError(error)} onRetry={() => refetch()} />
      ) : (
        <Skeleton className="h-40" />
      )}
    </FormSheet>
  );
}
