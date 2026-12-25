"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { DeleteRecordDialog } from "@/components/admin/delete-record-dialog";
import { FormAlert, FormSection, TextField, useZodForm } from "@/components/admin/form";
import type { ContentLocale } from "@/components/admin/locale-tabs";
import {
  DateTimeField,
  LocalizedFields,
  LookSection,
  RecordHeader,
  SelectField,
  SlugInput,
  type LocalizedFormField,
} from "@/components/admin/record-form";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import {
  fieldOf,
  giveawayFormSchema,
  type GiveawayFormValues,
  giveawayKindLabels,
  giveawayKinds,
  giveawayPayload,
  giveawayValues,
} from "@/lib/admin/activity";
import type { AdminGiveaway } from "@/lib/admin/activity-types";
import { useCreateGiveawayMutation, useDeleteGiveawayMutation, useUpdateGiveawayMutation } from "@/lib/admin/api/activity";
import { firstLocaleWithError } from "@/lib/admin/fields";
import { showSaveError } from "@/lib/admin/save-errors";

import { EntriesSection } from "./entries-section";

const listPath = "/admin/giveaways";

const textFields: LocalizedFormField<GiveawayFormValues>[] = [
  { name: "title", label: "Başlıq", required: true },
  { name: "prize", label: "Mükafat", required: true },
  { name: "rules", label: "Şərtlər", rows: 8 },
];

export function GiveawayForm({ giveaway, onRemoved }: { giveaway: AdminGiveaway | null; onRemoved: () => void }) {
  const router = useRouter();
  const [locale, setLocale] = useState<ContentLocale>("az");
  const [formError, setFormError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [createRecord] = useCreateGiveawayMutation();
  const [updateRecord] = useUpdateGiveawayMutation();
  const [deleteRecord] = useDeleteGiveawayMutation();
  const form = useZodForm(giveawayFormSchema, { defaultValues: giveawayValues(giveaway) });
  const { isDirty, isSubmitting, errors } = form.formState;
  const locked = Boolean(giveaway?.drawnAt);
  useUnsavedChanges(isDirty);

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      const body = giveawayPayload(values);
      try {
        if (giveaway) {
          const saved = await updateRecord({ id: giveaway.id, body }).unwrap();
          form.reset(giveawayValues(saved));
          toast.success("Dəyişikliklər yadda saxlanıldı.");
        } else {
          await createRecord(body).unwrap();
          form.reset(values);
          toast.success("Çəkiliş yaradıldı.");
          router.push(listPath);
        }
      } catch (error) {
        setFormError(showSaveError(error, form.setError, fieldOf(values)));
      }
    },
    (invalid) => {
      const failedLocale = textFields.map(({ name }) => firstLocaleWithError(invalid[name])).find(Boolean);
      if (failedLocale) setLocale(failedLocale);
      setFormError("Formada səhvlər var. İşarələnmiş sahələri düzəldin.");
    },
  );

  return (
    <>
      <RecordHeader
        title={giveaway ? giveaway.title.az : "Yeni çəkiliş"}
        description={locked ? "Qaliblər seçilib, çəkiliş daha dəyişdirilmir." : giveaway ? `İştirakçı sayı: ${giveaway.entryCount}` : "Ulduzla işarələnmiş sahələr məcburidir."}
        formId="giveaway-form"
        listPath={listPath}
        exists={giveaway !== null}
        saving={isSubmitting}
        uploading={uploading}
        locked={locked}
        onDelete={() => setDeleting(true)}
      />
      <form id="giveaway-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormAlert message={formError} />
        <fieldset disabled={locked} className="min-w-0">
          <div className="grid items-start gap-4 lg:grid-cols-3">
            <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
              <FormSection title="Əsas məlumat">
                <LocalizedFields
                  control={form.control}
                  fields={textFields}
                  errors={errors}
                  locale={locale}
                  onLocaleChange={setLocale}
                />
                <SlugInput control={form.control} />
              </FormSection>
              <FormSection title="Vaxt və mükafatlar">
                <p className="text-xs text-muted-foreground">Bütün vaxtlar Bakı vaxtı ilədir.</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <DateTimeField control={form.control} name="opensAt" label="İştirak başlayır" />
                  <DateTimeField control={form.control} name="closesAt" label="İştirak bitir" />
                  <TextField
                    control={form.control}
                    name="winnerCount"
                    label="Qalib sayı"
                    hint="Ən çox 100. Çəkilişdə iştirakçı azdırsa, hamısı qalib olur."
                    required
                    inputMode="numeric"
                  />
                </div>
              </FormSection>
            </div>
            <LookSection control={form.control} activeHint="Söndürülsə, çəkiliş saytda görünmür." onUploading={setUploading}>
              <SelectField
                control={form.control}
                name="kind"
                label="Növ"
                hint="Çəkilişdə qalib təsadüfi seçilir. Müsabiqədə iştirakçı cavab yazır, qalibi siz seçirsiniz."
                options={giveawayKinds}
                labels={giveawayKindLabels}
              />
            </LookSection>
          </div>
        </fieldset>
      </form>
      {giveaway ? <EntriesSection giveaway={giveaway} /> : null}
      {deleting && giveaway ? (
        <DeleteRecordDialog
          title={giveaway.title.az}
          conflict="Silinmədi: iştirakçılar var. Çəkilişi silmək əvəzinə gizlədin."
          onDelete={() => deleteRecord(giveaway.id).unwrap()}
          onClose={() => setDeleting(false)}
          onDeleted={() => {
            onRemoved();
            router.replace(listPath);
          }}
        />
      ) : null}
    </>
  );
}
