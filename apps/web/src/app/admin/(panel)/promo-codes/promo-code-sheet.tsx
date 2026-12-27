"use client";

import { useState } from "react";
import { useWatch } from "react-hook-form";
import { toast } from "sonner";

import { CustomerPicker } from "@/components/admin/customer-picker";
import { FormAlert, FormField, TextField, useZodForm } from "@/components/admin/form";
import { FormSheet } from "@/components/admin/form-sheet";
import { DateTimeField, SelectField, SwitchField } from "@/components/admin/record-form";
import { Button } from "@/components/ui/button";
import { fieldOf } from "@/lib/admin/activity";
import { useCreatePromoCodeMutation, useUpdatePromoCodeMutation } from "@/lib/admin/api/promotions";
import {
  customerLabel,
  discountTypeLabels,
  discountTypes,
  promoCodeFormSchema,
  promoCodePayload,
  promoCodeValues,
  usageLabel,
  type AdminPromoCode,
} from "@/lib/admin/promotions";
import { showSaveError } from "@/lib/admin/save-errors";

export function PromoCodeSheet({
  code,
  canManage,
  onClose,
}: {
  code: AdminPromoCode | null;
  canManage: boolean;
  onClose: () => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const [createCode] = useCreatePromoCodeMutation();
  const [updateCode] = useUpdatePromoCodeMutation();
  const [defaults] = useState(() => promoCodeValues(code, new Date().toISOString()));
  const form = useZodForm(promoCodeFormSchema, { defaultValues: defaults });
  const { control } = form;
  const { isDirty, isSubmitting } = form.formState;
  const [discountType, chosenCustomer] = useWatch({ control, name: ["discountType", "customerLabel"] });

  function choose(userId: string, label: string) {
    form.setValue("customerLabel", label);
    form.setValue("userId", userId, { shouldDirty: true });
    form.clearErrors("userId");
  }

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      const body = promoCodePayload(values);
      try {
        if (code) await updateCode({ id: code.id, body }).unwrap();
        else await createCode(body).unwrap();
        toast.success(code ? "Dəyişikliklər yadda saxlanıldı." : `Promo kod yaradıldı: ${body.code}`);
        onClose();
      } catch (error) {
        setFormError(showSaveError(error, form.setError, fieldOf(values)));
      }
    },
    () => setFormError("Formada səhvlər var. İşarələnmiş sahələri düzəldin."),
  );

  return (
    <FormSheet
      title={code ? code.code : "Yeni promo kod"}
      description={
        !canManage
          ? "Promo kodları yalnız administrator dəyişə bilər."
          : code
            ? `İşlədilib: ${usageLabel(code)}`
            : "Ulduzla işarələnmiş sahələr məcburidir."
      }
      dirty={isDirty}
      busy={isSubmitting}
      onClose={onClose}
      footer={
        canManage ? (
          <Button type="submit" form="promo-code-form" disabled={isSubmitting}>
            {isSubmitting ? "Saxlanılır" : code ? "Yadda saxla" : "Yarat"}
          </Button>
        ) : null
      }
    >
      <form id="promo-code-form" onSubmit={onSubmit} noValidate>
        <fieldset disabled={!canManage} className="flex min-w-0 flex-col gap-4">
          <FormAlert message={formError} />
          <SwitchField
            control={control}
            name="active"
            label="Kod aktivdir"
            hint="Söndürülmüş kod səbətdə qəbul olunmur."
          />
          <TextField
            control={control}
            name="code"
            label="Kod"
            hint="Müştəri böyük və ya kiçik hərflə yaza bilər."
            required
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            className="uppercase"
          />
          <TextField
            control={control}
            name="note"
            label="Qeyd"
            hint="Yalnız əməkdaşlar görür."
            autoComplete="off"
          />
          <FormField
            control={control}
            name="userId"
            label="Müştəri"
            hint="Müştəri seçsəniz, kod şəxsi təklif olur. Seçməsəniz, hamı üçün işləyir."
            render={({ field, id, invalid, describedBy }) =>
              field.value ? (
                <div className="border-border flex items-center justify-between gap-3 rounded-md border px-3 py-1.5">
                  <span className="min-w-0 font-bold break-words">{chosenCustomer}</span>
                  <Button
                    id={id}
                    variant="ghost"
                    size="sm"
                    aria-label={`Müştərini seçimdən çıxar: ${chosenCustomer}`}
                    aria-describedby={describedBy}
                    onClick={() => choose("", "")}
                  >
                    Çıxar
                  </Button>
                </div>
              ) : canManage ? (
                <CustomerPicker
                  id={id}
                  invalid={invalid}
                  describedBy={describedBy}
                  onPick={(customer) => choose(customer.id, customerLabel(customer))}
                />
              ) : (
                <p id={id}>Hamı üçün</p>
              )
            }
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              control={control}
              name="discountType"
              label="Endirim növü"
              options={discountTypes}
              labels={discountTypeLabels}
            />
            <TextField
              control={control}
              name="discountValue"
              label={discountType === "PERCENT" ? "Endirim (%)" : "Endirim (₼)"}
              required
              inputMode="decimal"
            />
            <TextField
              control={control}
              name="maxDiscount"
              label="Ən çox endirim (₼)"
              hint="Boş buraxsanız, hədd yoxdur."
              inputMode="decimal"
            />
            <TextField
              control={control}
              name="minTotal"
              label="Ən az səbət (₼)"
              hint="0 yazsanız, hədd yoxdur."
              required
              inputMode="decimal"
            />
            <DateTimeField control={control} name="startsAt" label="Başlayır" hint="Bakı vaxtı ilə." />
            <TextField
              control={control}
              name="endsAt"
              label="Bitir"
              hint="Boş buraxsanız, müddətsizdir."
              type="datetime-local"
              max="2099-12-31T23:59"
            />
            <TextField
              control={control}
              name="maxUses"
              label="Cəmi neçə dəfə"
              hint="Boş buraxsanız, limit yoxdur."
              inputMode="numeric"
            />
            <TextField
              control={control}
              name="maxUsesPerUser"
              label="Bir müştəri neçə dəfə"
              hint="Boş buraxsanız, limit yoxdur."
              inputMode="numeric"
            />
          </div>
          <SwitchField
            control={control}
            name="withCampaigns"
            label="Kampaniya ilə birlikdə işləyir"
            hint="Söndürülsə, kod yalnız kampaniya endirimi olmayan məhsullara tətbiq olunur."
          />
        </fieldset>
      </form>
    </FormSheet>
  );
}
