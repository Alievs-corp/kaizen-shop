"use client";

import { useState } from "react";
import { toast } from "sonner";

import { FormAlert, FormSection, TextField, useZodForm } from "@/components/admin/form";
import { FormSkeleton } from "@/components/admin/form-skeleton";
import { PageHeader } from "@/components/admin/page-header";
import { SwitchField } from "@/components/admin/record-form";
import { ErrorState } from "@/components/admin/states";
import { useViewer } from "@/components/admin/viewer";
import { Button } from "@/components/ui/button";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { fieldOf } from "@/lib/admin/activity";
import { describeError } from "@/lib/admin/api/errors";
import { useGetLoyaltyRulesQuery, useUpdateLoyaltyRulesMutation } from "@/lib/admin/api/loyalty";
import { rulesFormSchema, rulesPayload, rulesValues } from "@/lib/admin/loyalty";
import { showSaveError } from "@/lib/admin/save-errors";
import { rankNames } from "@/lib/account";
import type { LoyaltyProgramme } from "@/lib/api/types";

function RulesForm({ rules, editable }: { rules: LoyaltyProgramme; editable: boolean }) {
  const [formError, setFormError] = useState<string | null>(null);
  const [updateRules] = useUpdateLoyaltyRulesMutation();
  const form = useZodForm(rulesFormSchema, { defaultValues: rulesValues(rules) });
  const { control } = form;
  const { isDirty, isSubmitting, errors } = form.formState;
  const ranksProblem = errors.ranks?.message ?? errors.ranks?.root?.message;
  useUnsavedChanges(isDirty);

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      const isField = fieldOf(values);
      try {
        form.reset(rulesValues(await updateRules(rulesPayload(values)).unwrap()));
        toast.success("Bonus qaydaları yadda saxlanıldı.");
      } catch (error) {
        setFormError(showSaveError(error, form.setError, (path) => path === "ranks" || isField(path)));
      }
    },
    () => setFormError("Formada səhvlər var. İşarələnmiş sahələri düzəldin."),
  );

  return (
    <>
      <PageHeader
        title="Bonus qaydaları"
        description={
          editable
            ? "Dəyişiklik növbəti alışlardan işləyir, artıq yazılmış bonuslar dəyişmir."
            : "Bonus qaydalarını yalnız administrator dəyişə bilər."
        }
        actions={
          editable ? (
            <Button type="submit" form="rules-form" disabled={isSubmitting}>
              {isSubmitting ? "Saxlanılır" : "Yadda saxla"}
            </Button>
          ) : null
        }
      />
      <form id="rules-form" onSubmit={onSubmit} noValidate>
        <fieldset disabled={!editable} className="flex min-w-0 flex-col gap-4">
          <FormAlert message={formError} />
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <FormSection title="Proqram">
              <SwitchField
                control={control}
                name="active"
                label="Bonus proqramı işləyir"
                hint="Söndürülsə, bonus qazanmaq və xərcləmək dayanır. Balanslar saxlanılır."
              />
              <TextField
                control={control}
                name="earnPercent"
                label="Alışdan qazanılan bonus (%)"
                hint="Endirimlər və işlədilən bonuslar çıxılandan sonra qalan məbləğdən hesablanır. 1 bonus 1 AZN-dir."
                required
                inputMode="decimal"
              />
              <TextField
                control={control}
                name="maxSpendPercent"
                label="Səbətin bonusla ödənilə bilən hissəsi (%)"
                hint="0 yazsanız, bonusla ödəmək olmur."
                required
                inputMode="decimal"
              />
              <TextField
                control={control}
                name="minSpendTotal"
                label="Bonusla ödəmək üçün ən az səbət (₼)"
                hint="0 yazsanız, hədd yoxdur."
                required
                inputMode="decimal"
              />
            </FormSection>
            <FormSection title="Dost dəvəti">
              <p className="text-muted-foreground text-xs">
                Bonus dəvət olunan müştəri ilk alışını tamamlayanda hər iki tərəfə yazılır.
              </p>
              <TextField
                control={control}
                name="referrerBonus"
                label="Dəvət edənə bonus"
                required
                inputMode="decimal"
              />
              <TextField
                control={control}
                name="refereeBonus"
                label="Dəvət olunana bonus"
                required
                inputMode="decimal"
              />
            </FormSection>
          </div>
          <FormSection title="Rütbələr">
            <p className="text-muted-foreground text-xs">
              Rütbə müştərinin bütün alışlarının cəminə görə verilir. Həddi boş olan rütbəyə hələ çatmaq
              olmur. Əlavə faiz əsas bonus faizinin üstünə gəlir.
            </p>
            {ranksProblem ? (
              <p role="alert" className="text-destructive text-xs font-bold">
                {ranksProblem}
              </p>
            ) : null}
            <ul className="divide-border flex flex-col divide-y">
              {rules.ranks.map(({ rank }, index) => (
                <li key={rank} className="grid items-start gap-4 py-4 first:pt-0 last:pb-0 sm:grid-cols-3">
                  <p className="font-bold sm:pt-7">{rankNames[rank]}</p>
                  {rank === "KOHAI" ? (
                    <p className="text-muted-foreground sm:pt-7">Hər müştəri bu rütbə ilə başlayır.</p>
                  ) : (
                    <TextField
                      control={control}
                      name={`ranks.${index}.threshold`}
                      label={`Alışların cəmi: ${rankNames[rank]} (₼)`}
                      inputMode="decimal"
                    />
                  )}
                  <TextField
                    control={control}
                    name={`ranks.${index}.extraPercent`}
                    label={`Əlavə bonus: ${rankNames[rank]} (%)`}
                    required
                    inputMode="decimal"
                  />
                </li>
              ))}
            </ul>
          </FormSection>
        </fieldset>
      </form>
    </>
  );
}

export function RulesView() {
  const editable = useViewer().role === "ADMIN";
  const { data, error, isFetching, refetch } = useGetLoyaltyRulesQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const [opened, setOpened] = useState(false);
  const ready = Boolean(data) && (opened || !isFetching);
  if (ready && !opened) setOpened(true);

  if (data && ready) return <RulesForm rules={data} editable={editable} />;
  if (error) return <ErrorState message={describeError(error)} onRetry={() => refetch()} />;
  return <FormSkeleton />;
}
