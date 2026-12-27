"use client";

import { Copy } from "iconsax-reactjs";
import { useState } from "react";
import { toast } from "sonner";

import { FormAlert, TextField, useZodForm } from "@/components/admin/form";
import { FormSheet } from "@/components/admin/form-sheet";
import { Button } from "@/components/ui/button";
import { fieldOf } from "@/lib/admin/activity";
import { useIssueCertificateMutation } from "@/lib/admin/api/promotions";
import { certificateFormSchema, certificatePayload, type IssuedCertificate } from "@/lib/admin/promotions";
import { conflictText, saveConflict, showSaveError } from "@/lib/admin/save-errors";
import { formatPrice } from "@/lib/money";

function IssuedCode({ issued, onClose }: { issued: IssuedCertificate; onClose: () => void }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(issued.code);
      toast.success("Kod kopyalandı.");
    } catch {
      toast.error("Kodu kopyalamaq alınmadı. Onu seçib özünüz kopyalayın.");
    }
  }

  return (
    <FormSheet
      title="Sertifikat hazırdır"
      description="Bu kod bir daha göstərilməyəcək. Bağlamazdan əvvəl onu saxlayın."
      dirty
      busy
      onClose={onClose}
      footer={<Button onClick={onClose}>Kodu saxladım, bağla</Button>}
    >
      <p
        translate="no"
        className="border-ink bg-mist rounded-lg border-2 p-4 text-center text-xl font-bold break-all select-all"
      >
        {issued.code}
      </p>
      <p>Məbləğ: {formatPrice(issued.certificate.amount)}</p>
      <Button variant="outline" className="self-start" onClick={copy}>
        <Copy />
        Kodu kopyala
      </Button>
    </FormSheet>
  );
}

export function IssueSheet({ onClose }: { onClose: () => void }) {
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [formError, setFormError] = useState<string | null>(null);
  const [issued, setIssued] = useState<IssuedCertificate | null>(null);
  const [issue] = useIssueCertificateMutation();
  const form = useZodForm(certificateFormSchema, { defaultValues: { amount: "", expiresAt: "", note: "" } });
  const { control } = form;
  const { isDirty, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      setIssued(await issue(certificatePayload(values, requestId)).unwrap());
    } catch (error) {
      const conflict = saveConflict(error, "This certificate was already issued");
      setFormError(
        conflict === "retry" ? conflictText : showSaveError(error, form.setError, fieldOf(values)),
      );
      if (conflict === "written") setRequestId(crypto.randomUUID());
    }
  });

  if (issued) return <IssuedCode issued={issued} onClose={onClose} />;

  return (
    <FormSheet
      title="Yeni hədiyyə sertifikatı"
      description="Kod yaradılandan sonra bir dəfə göstəriləcək."
      dirty={isDirty}
      busy={isSubmitting}
      onClose={onClose}
      footer={
        <Button type="submit" form="certificate-form" disabled={isSubmitting}>
          {isSubmitting ? "Yaradılır" : "Sertifikat yarat"}
        </Button>
      }
    >
      <form id="certificate-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormAlert message={formError} />
        <TextField
          control={control}
          name="amount"
          label="Məbləğ (₼)"
          required
          inputMode="decimal"
          autoComplete="off"
        />
        <TextField
          control={control}
          name="expiresAt"
          label="Son vaxt"
          hint="Bakı vaxtı ilə. Boş buraxsanız, müddətsizdir."
          type="datetime-local"
          max="2099-12-31T23:59"
        />
        <TextField
          control={control}
          name="note"
          label="Qeyd"
          hint="Yalnız əməkdaşlar görür."
          autoComplete="off"
        />
      </form>
    </FormSheet>
  );
}
