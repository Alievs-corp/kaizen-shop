"use client";

import { useState } from "react";
import { toast } from "sonner";

import { FormAlert, TextField, useZodForm } from "@/components/admin/form";
import { FormSheet } from "@/components/admin/form-sheet";
import { Button } from "@/components/ui/button";
import { fieldOf } from "@/lib/admin/activity";
import { useChangeCertificateExpiryMutation } from "@/lib/admin/api/promotions";
import { fromBakuInput, toBakuInput } from "@/lib/admin/baku-time";
import { certificateExpirySchema, type AdminCertificate } from "@/lib/admin/promotions";
import { showSaveError } from "@/lib/admin/save-errors";

export function ExpirySheet({ certificate, onClose }: { certificate: AdminCertificate; onClose: () => void }) {
  const [formError, setFormError] = useState<string | null>(null);
  const [changeExpiry] = useChangeCertificateExpiryMutation();
  const form = useZodForm(certificateExpirySchema(certificate), {
    defaultValues: { expiresAt: toBakuInput(certificate.expiresAt) },
  });
  const { isDirty, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await changeExpiry({
        id: certificate.id,
        expiresAt: values.expiresAt ? fromBakuInput(values.expiresAt) : null,
      }).unwrap();
      toast.success(values.expiresAt ? "Sertifikatın müddəti dəyişdi." : "Sertifikat müddətsiz oldu.");
      onClose();
    } catch (error) {
      setFormError(showSaveError(error, form.setError, fieldOf(values)));
    }
  });

  return (
    <FormSheet
      title={`Müddət: ${certificate.ending}`}
      description={
        certificate.purchased
          ? "Müştəri bu sertifikatı alıb, ona görə müddəti yalnız uzatmaq və ya müddətsiz etmək olar."
          : "Vaxtı bitmiş sertifikat yeni müddətlə yenidən işləyir."
      }
      dirty={isDirty}
      busy={isSubmitting}
      onClose={onClose}
      footer={
        <Button type="submit" form="certificate-expiry-form" disabled={!isDirty || isSubmitting}>
          {isSubmitting ? "Saxlanılır" : "Yadda saxla"}
        </Button>
      }
    >
      <form id="certificate-expiry-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormAlert message={formError} />
        <TextField
          control={form.control}
          name="expiresAt"
          label="Son vaxt"
          hint="Bakı vaxtı ilə. Boş buraxsanız, müddətsizdir."
          type="datetime-local"
          max="2099-12-31T23:59"
        />
      </form>
    </FormSheet>
  );
}
