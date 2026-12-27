"use client";

import { useState } from "react";
import { toast } from "sonner";

import { FormAlert, TextField, useZodForm } from "@/components/admin/form";
import { FormSheet } from "@/components/admin/form-sheet";
import { Button } from "@/components/ui/button";
import { fieldOf } from "@/lib/admin/activity";
import { useRefundOrderMutation } from "@/lib/admin/api/orders";
import { formatDateTime } from "@/lib/admin/format";
import {
  choosesItems,
  refundFormSchema,
  refundOutcome,
  refundPayload,
  refundValues,
  type Refundable,
} from "@/lib/admin/orders";
import { showSaveError } from "@/lib/admin/save-errors";
import type { Order } from "@/lib/api/types";
import { comparePrices, formatPrice } from "@/lib/money";

export function RefundSheet({
  order,
  refundable,
  onClose,
}: {
  order: Order;
  refundable: Refundable;
  onClose: () => void;
}) {
  const [requestId] = useState(() => crypto.randomUUID());
  const [formError, setFormError] = useState<string | null>(null);
  const [refund] = useRefundOrderMutation();
  const [schema] = useState(() => refundFormSchema(refundable));
  const form = useZodForm(schema, {
    defaultValues: refundValues(refundable),
  });
  const { control } = form;
  const { isDirty, isSubmitting } = form.formState;
  const byItem = choosesItems(refundable);
  const withDelivery = comparePrices(refundable.delivery, "0") > 0;

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      try {
        const outcome = refundOutcome(
          await refund({ id: order.id, body: refundPayload(values, requestId) }).unwrap(),
          requestId,
        );
        if (outcome.ok) toast.success(outcome.text);
        else toast.warning(outcome.text, { duration: 10_000 });
        onClose();
      } catch (error) {
        setFormError(showSaveError(error, form.setError, (path) => path !== "goods" || !byItem ? fieldOf(values)(path) : false));
      }
    },
    () => setFormError("Formada səhvlər var. İşarələnmiş sahələri düzəldin."),
  );

  return (
    <FormSheet
      title={`№${order.number}: pulu qaytar`}
      description={
        refundable.until
          ? `Geri qaytarma ${formatDateTime(refundable.until)} tarixinə qədər mümkündür.`
          : "Pul müştərinin ödədiyi karta qayıdır."
      }
      dirty={isDirty}
      busy={isSubmitting}
      onClose={onClose}
      footer={
        <Button type="submit" variant="destructive" form="refund-form" disabled={isSubmitting}>
          {isSubmitting ? "Göndərilir" : "Pulu qaytar"}
        </Button>
      }
    >
      <form id="refund-form" onSubmit={onSubmit} noValidate className="flex min-w-0 flex-col gap-4">
        <FormAlert message={formError} />
        {byItem ? (
          <fieldset className="flex min-w-0 flex-col gap-4">
            <legend className="mb-2 font-bold">Qaytarılan məhsullar</legend>
            <p className="text-muted-foreground text-xs">
              Yalnız qaytarılan məhsulun qarşısına məbləğ yazın. Satıcının qazancı və komissiya buna görə azalır.
              Sifariş bonus və ya sertifikatla ödənilibsə, həmin hissə onların üstünə qayıdır.
            </p>
            {refundable.items.map((item, index) => (
              <div key={item.lineId} className="flex items-start gap-2">
                <TextField
                  control={control}
                  name={`items.${index}.amount`}
                  label={[item.name, item.variantName].filter(Boolean).join(", ")}
                  hint={`Ən çoxu ${formatPrice(item.left)}`}
                  inputMode="decimal"
                  placeholder="0.00"
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  className="mt-5"
                  aria-label={`Tam məbləğ: ${item.name}`}
                  onClick={() =>
                    form.setValue(`items.${index}.amount`, item.left, { shouldDirty: true, shouldValidate: true })
                  }
                >
                  Tam məbləğ
                </Button>
              </div>
            ))}
          </fieldset>
        ) : (
          <TextField
            control={control}
            name="goods"
            label="Məhsulların dəyəri (₼)"
            hint={`Ən çoxu ${formatPrice(refundable.goods)}. Sifariş bonus və ya sertifikatla ödənilibsə, həmin hissə onların üstünə qayıdır.`}
            required
            inputMode="decimal"
          />
        )}
        {withDelivery ? (
          <TextField
            control={control}
            name="delivery"
            label="Çatdırılma haqqı (₼)"
            hint={`Ən çoxu ${formatPrice(refundable.delivery)}. Qaytarmırsınızsa, 0 saxlayın.`}
            required
            inputMode="decimal"
          />
        ) : null}
        <TextField
          control={control}
          name="reason"
          label="Səbəb"
          hint="Audit jurnalına yazılır."
          required
          autoComplete="off"
        />
      </form>
    </FormSheet>
  );
}
