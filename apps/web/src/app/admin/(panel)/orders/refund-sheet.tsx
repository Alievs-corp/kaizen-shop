"use client";

import { useState } from "react";
import { toast } from "sonner";

import { FormAlert, TextField, useZodForm } from "@/components/admin/form";
import { FormSheet } from "@/components/admin/form-sheet";
import { Button } from "@/components/ui/button";
import { fieldOf } from "@/lib/admin/activity";
import { useRefundOrderMutation } from "@/lib/admin/api/orders";
import { formatDateTime } from "@/lib/admin/format";
import { refundFormSchema, refundOutcome, type Refundable } from "@/lib/admin/orders";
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
    defaultValues: { goods: refundable.goods, delivery: "0.00", reason: "" },
  });
  const { control } = form;
  const { isDirty, isSubmitting } = form.formState;
  const withDelivery = comparePrices(refundable.delivery, "0") > 0;

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      try {
        const outcome = refundOutcome(
          await refund({ id: order.id, body: { requestId, ...values } }).unwrap(),
          requestId,
        );
        if (outcome.ok) toast.success(outcome.text);
        else toast.warning(outcome.text, { duration: 10_000 });
        onClose();
      } catch (error) {
        setFormError(showSaveError(error, form.setError, fieldOf(values)));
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
        <TextField
          control={control}
          name="goods"
          label="Məhsulların dəyəri (₼)"
          hint={`Ən çoxu ${formatPrice(refundable.goods)}. Sifariş bonus və ya sertifikatla ödənilibsə, həmin hissə onların üstünə qayıdır.`}
          required
          inputMode="decimal"
        />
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
