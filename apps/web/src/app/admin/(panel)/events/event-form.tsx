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
  SwitchField,
  type LocalizedFormField,
} from "@/components/admin/record-form";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import {
  eventFormSchema,
  type EventFormValues,
  eventKindLabels,
  eventKinds,
  eventPayload,
  eventValues,
  fieldOf,
} from "@/lib/admin/activity";
import type { AdminEvent } from "@/lib/admin/activity-types";
import { useCreateEventMutation, useDeleteEventMutation, useUpdateEventMutation } from "@/lib/admin/api/activity";
import { firstLocaleWithError } from "@/lib/admin/fields";
import { showSaveError } from "@/lib/admin/save-errors";

import { RegistrationsSection } from "./registrations-section";

const listPath = "/admin/events";

const textFields: LocalizedFormField<EventFormValues>[] = [
  { name: "title", label: "Başlıq", required: true },
  { name: "place", label: "Məkan", required: true },
  { name: "summary", label: "Qısa mətn", rows: 3 },
  { name: "description", label: "Təsvir", rows: 8 },
];

export function EventForm({ event, onRemoved }: { event: AdminEvent | null; onRemoved: () => void }) {
  const router = useRouter();
  const [locale, setLocale] = useState<ContentLocale>("az");
  const [formError, setFormError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [createRecord] = useCreateEventMutation();
  const [updateRecord] = useUpdateEventMutation();
  const [deleteRecord] = useDeleteEventMutation();
  const form = useZodForm(eventFormSchema, { defaultValues: eventValues(event) });
  const { isDirty, isSubmitting, errors } = form.formState;
  useUnsavedChanges(isDirty);

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      const body = eventPayload(values);
      try {
        if (event) {
          const saved = await updateRecord({ id: event.id, body }).unwrap();
          form.reset(eventValues(saved));
          toast.success("Dəyişikliklər yadda saxlanıldı.");
        } else {
          await createRecord(body).unwrap();
          form.reset(values);
          toast.success("Tədbir yaradıldı.");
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
        title={event ? event.title.az : "Yeni tədbir"}
        description={event ? `Qeydiyyat: ${event.registeredCount}` : "Ulduzla işarələnmiş sahələr məcburidir."}
        formId="event-form"
        listPath={listPath}
        exists={event !== null}
        saving={isSubmitting}
        uploading={uploading}
        onDelete={() => setDeleting(true)}
      />
      <form id="event-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormAlert message={formError} />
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
            <FormSection title="Vaxt və yerlər">
              <p className="text-xs text-muted-foreground">Bütün vaxtlar Bakı vaxtı ilədir.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <DateTimeField control={form.control} name="startsAt" label="Başlayır" />
                <DateTimeField control={form.control} name="endsAt" label="Bitir" />
                <DateTimeField control={form.control} name="registrationClosesAt" label="Qeydiyyat bağlanır" />
                <TextField
                  control={form.control}
                  name="capacity"
                  label="Yer sayı"
                  hint={
                    event && event.registeredCount > 0
                      ? `Artıq qeydiyyatdan keçib: ${event.registeredCount}. Boş qalsa, limit yoxdur.`
                      : "Boş qalsa, limit yoxdur."
                  }
                  inputMode="numeric"
                />
              </div>
            </FormSection>
          </div>
          <LookSection control={form.control} activeHint="Söndürülsə, tədbir saytda görünmür." onUploading={setUploading}>
            <SelectField control={form.control} name="kind" label="Növ" options={eventKinds} labels={eventKindLabels} />
            <SwitchField
              control={form.control}
              name="cancelled"
              label="Ləğv edilib"
              hint="Tədbir saytda qalır, amma ləğv edildiyi yazılır və qeydiyyat bağlanır."
            />
          </LookSection>
        </div>
      </form>
      {event ? <RegistrationsSection event={event} /> : null}
      {deleting && event ? (
        <DeleteRecordDialog
          title={event.title.az}
          conflict="Silinmədi: qeydiyyatdan keçənlər var. Tədbiri silmək əvəzinə ləğv edin və ya gizlədin."
          onDelete={() => deleteRecord(event.id).unwrap()}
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
