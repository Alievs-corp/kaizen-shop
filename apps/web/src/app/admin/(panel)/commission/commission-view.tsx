"use client";

import { useState } from "react";
import { toast } from "sonner";

import { FormAlert, FormSection, TextField, useZodForm } from "@/components/admin/form";
import { FormSkeleton } from "@/components/admin/form-skeleton";
import { PageHeader } from "@/components/admin/page-header";
import { ErrorState } from "@/components/admin/states";
import { Button } from "@/components/ui/button";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { fieldOf } from "@/lib/admin/activity";
import { useGetCategoriesQuery } from "@/lib/admin/api/categories";
import { describeError, isAdminApiError } from "@/lib/admin/api/errors";
import { useGetCommissionQuery, useUpdateCommissionMutation } from "@/lib/admin/api/seller-money";
import { categoryOptions } from "@/lib/admin/categories";
import {
  commissionFormSchema,
  commissionPayload,
  commissionValues,
  filledRows,
  type CommissionRates,
} from "@/lib/admin/commission";
import { showSaveError } from "@/lib/admin/save-errors";

type CategoryOption = { value: string; label: string };

function restoreRows(error: unknown, rows: readonly number[]): unknown {
  if (!isAdminApiError(error)) return error;
  const fields = Object.fromEntries(
    Object.entries(error.fields).map(([key, message]) => [
      key.replace(/^categories\[(\d+)\]\.\w+$/, (_, sent: string) => `categories[${rows[Number(sent)] ?? sent}].percent`),
      message,
    ]),
  );
  return { ...error, fields };
}

function CommissionForm({ rates, categories }: { rates: CommissionRates; categories: CategoryOption[] }) {
  const [formError, setFormError] = useState<string | null>(null);
  const [updateCommission] = useUpdateCommissionMutation();
  const ids = categories.map(({ value }) => value);
  const form = useZodForm(commissionFormSchema, { defaultValues: commissionValues(rates, ids) });
  const { control } = form;
  const { isDirty, isSubmitting } = form.formState;
  useUnsavedChanges(isDirty);

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      try {
        const saved = await updateCommission(commissionPayload(values)).unwrap();
        form.reset(commissionValues(saved, ids));
        toast.success("Komissiya yadda saxlanıldı.");
      } catch (error) {
        setFormError(showSaveError(restoreRows(error, filledRows(values)), form.setError, fieldOf(values)));
      }
    },
    () => setFormError("Formada səhvlər var. İşarələnmiş sahələri düzəldin."),
  );

  return (
    <>
      <PageHeader
        title="Komissiya"
        description="Satıcının satışından Kaizen-ə qalan hissə. Dəyişiklik yalnız yeni sifarişlərə aiddir."
        actions={
          <Button type="submit" form="commission-form" disabled={isSubmitting}>
            {isSubmitting ? "Saxlanılır" : "Yadda saxla"}
          </Button>
        }
      />
      <form id="commission-form" onSubmit={onSubmit} noValidate className="flex max-w-3xl min-w-0 flex-col gap-4">
        <FormAlert message={formError} />
        <FormSection title="Ümumi faiz">
          <TextField
            control={control}
            name="defaultPercent"
            label="Komissiya (%)"
            hint="Endirimlərdən sonrakı məhsul qiymətindən hesablanır. Bonus, sertifikat və çatdırılma haqqı bu hesaba təsir etmir."
            required
            inputMode="decimal"
            className="max-w-60"
          />
        </FormSection>
        <FormSection title="Kateqoriyalar">
          <p className="text-muted-foreground text-xs">
            Boş qalan kateqoriyaya üst kateqoriyanın faizi, o da boşdursa, ümumi faiz tətbiq olunur. Satıcının öz faizi
            varsa, o hamısından üstündür.
          </p>
          {categories.length === 0 ? (
            <p className="text-muted-foreground">Hələ kateqoriya yoxdur.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {categories.map(({ value, label }, index) => (
                <TextField
                  key={value}
                  control={control}
                  name={`categories.${index}.percent`}
                  label={`${label} (%)`}
                  inputMode="decimal"
                />
              ))}
            </div>
          )}
        </FormSection>
      </form>
    </>
  );
}

export function CommissionView() {
  const rates = useGetCommissionQuery(undefined, { refetchOnMountOrArgChange: true });
  const categories = useGetCategoriesQuery();
  const [opened, setOpened] = useState(false);
  const ready = Boolean(rates.data && categories.data) && (opened || !rates.isFetching);
  if (ready && !opened) setOpened(true);

  if (rates.data && categories.data && ready) {
    return <CommissionForm rates={rates.data} categories={categoryOptions(categories.data, ({ id }) => id)} />;
  }
  const error = rates.error ?? categories.error;
  if (error) {
    return (
      <ErrorState
        message={describeError(error)}
        onRetry={() => {
          rates.refetch();
          categories.refetch();
        }}
      />
    );
  }
  return <FormSkeleton />;
}
