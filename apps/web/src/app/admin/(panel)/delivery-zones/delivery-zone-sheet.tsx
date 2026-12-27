"use client";

import { useState } from "react";
import { toast } from "sonner";

import { FormAlert, TextField, useZodForm } from "@/components/admin/form";
import { FormSheet } from "@/components/admin/form-sheet";
import { SwitchField } from "@/components/admin/record-form";
import { Button } from "@/components/ui/button";
import { fieldOf } from "@/lib/admin/activity";
import { useCreateDeliveryZoneMutation, useUpdateDeliveryZoneMutation } from "@/lib/admin/api/orders";
import {
  deliveryZonePayload,
  deliveryZoneSchema,
  deliveryZoneValues,
  type AdminDeliveryZone,
} from "@/lib/admin/delivery-zones";
import { showSaveError } from "@/lib/admin/save-errors";

export function DeliveryZoneSheet({
  zone,
  nextSortOrder,
  onClose,
}: {
  zone: AdminDeliveryZone | null;
  nextSortOrder: number;
  onClose: () => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const [createZone] = useCreateDeliveryZoneMutation();
  const [updateZone] = useUpdateDeliveryZoneMutation();
  const form = useZodForm(deliveryZoneSchema, { defaultValues: deliveryZoneValues(zone, nextSortOrder) });
  const { control } = form;
  const { isDirty, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      const body = deliveryZonePayload(values);
      try {
        if (zone) await updateZone({ id: zone.id, body }).unwrap();
        else await createZone(body).unwrap();
        toast.success(zone ? "Dəyişikliklər yadda saxlanıldı." : `Ərazi yaradıldı: ${body.name.az}`);
        onClose();
      } catch (error) {
        setFormError(showSaveError(error, form.setError, fieldOf(values)));
      }
    },
    () => setFormError("Formada səhvlər var. İşarələnmiş sahələri düzəldin."),
  );

  return (
    <FormSheet
      title={zone ? zone.name.az : "Yeni ərazi"}
      description="Verilmiş sifarişlərin çatdırılma haqqı dəyişmir, yeni qiymət yalnız sonrakı sifarişlərə aiddir."
      dirty={isDirty}
      busy={isSubmitting}
      onClose={onClose}
      footer={
        <Button type="submit" form="delivery-zone-form" disabled={isSubmitting}>
          {isSubmitting ? "Saxlanılır" : zone ? "Yadda saxla" : "Yarat"}
        </Button>
      }
    >
      <form id="delivery-zone-form" onSubmit={onSubmit} noValidate className="flex min-w-0 flex-col gap-4">
        <FormAlert message={formError} />
        <SwitchField
          control={control}
          name="active"
          label="Ərazi aktivdir"
          hint="Gizli ərazi sifariş verəndə görünmür."
        />
        <TextField control={control} name="name.az" label="Ad (azərbaycanca)" required autoComplete="off" />
        <TextField
          control={control}
          name="name.ru"
          label="Ad (rusca)"
          hint="Boş buraxsanız, azərbaycanca ad görünür."
          lang="ru"
          autoComplete="off"
        />
        <TextField
          control={control}
          name="name.en"
          label="Ad (ingiliscə)"
          hint="Boş buraxsanız, azərbaycanca ad görünür."
          lang="en"
          autoComplete="off"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            control={control}
            name="fee"
            label="Çatdırılma haqqı (₼)"
            hint="0 yazsanız, çatdırılma pulsuzdur."
            required
            inputMode="decimal"
          />
          <TextField
            control={control}
            name="freeFrom"
            label="Bu məbləğdən pulsuz (₼)"
            hint="Boş buraxsanız, hədd yoxdur."
            inputMode="decimal"
          />
          <TextField control={control} name="sortOrder" label="Sıra" required inputMode="numeric" />
        </div>
      </form>
    </FormSheet>
  );
}
