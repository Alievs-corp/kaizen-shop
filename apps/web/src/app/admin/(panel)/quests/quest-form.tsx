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
  SlugInput,
  type LocalizedFormField,
} from "@/components/admin/record-form";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { fieldOf } from "@/lib/admin/activity";
import type { AdminQuest } from "@/lib/admin/activity-types";
import { useCreateQuestMutation, useDeleteQuestMutation, useUpdateQuestMutation } from "@/lib/admin/api/quests";
import { firstLocaleWithError } from "@/lib/admin/fields";
import { questFormSchema, type QuestFormValues, questPayload, questValues } from "@/lib/admin/quests";
import { showSaveError } from "@/lib/admin/save-errors";

import { SubmissionsSection } from "./submissions-section";

const listPath = "/admin/quests";

const textFields: LocalizedFormField<QuestFormValues>[] = [
  { name: "title", label: "Başlıq", required: true },
  { name: "description", label: "Nə etmək lazımdır", rows: 8 },
];

function describeQuest(quest: AdminQuest | null, canManage: boolean): string {
  if (!canManage) return "Cavabları yoxlaya bilərsiniz. Tapşırığı və bonusu yalnız administrator dəyişir.";
  if (!quest) return "Ulduzla işarələnmiş sahələr məcburidir.";
  return `Bonus alıb: ${quest.approvedCount}. Yoxlanılır: ${quest.pendingCount}.`;
}

export function QuestForm({
  quest,
  canManage,
  onRemoved,
}: {
  quest: AdminQuest | null;
  canManage: boolean;
  onRemoved: () => void;
}) {
  const router = useRouter();
  const [locale, setLocale] = useState<ContentLocale>("az");
  const [formError, setFormError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [revision, setRevision] = useState(quest?.revision);
  const [createRecord] = useCreateQuestMutation();
  const [updateRecord] = useUpdateQuestMutation();
  const [deleteRecord] = useDeleteQuestMutation();
  const form = useZodForm(questFormSchema, { defaultValues: questValues(quest) });
  const { isDirty, isSubmitting, errors } = form.formState;
  useUnsavedChanges(isDirty);

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      const body = questPayload(values);
      try {
        if (quest) {
          const saved = await updateRecord({ id: quest.id, body: { ...body, revision } }).unwrap();
          setRevision(saved.revision);
          form.reset(questValues(saved));
          toast.success("Dəyişikliklər yadda saxlanıldı.");
        } else {
          await createRecord(body).unwrap();
          form.reset(values);
          toast.success("Tapşırıq yaradıldı.");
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
        title={quest ? quest.title.az : "Yeni tapşırıq"}
        description={describeQuest(quest, canManage)}
        formId="quest-form"
        listPath={listPath}
        exists={quest !== null}
        saving={isSubmitting}
        uploading={uploading}
        locked={!canManage}
        onDelete={() => setDeleting(true)}
      />
      {quest ? <SubmissionsSection quest={quest} /> : null}
      <form id="quest-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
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
                disabled={!canManage}
              />
              <fieldset disabled={!canManage} className="min-w-0">
                <SlugInput control={form.control} />
              </fieldset>
            </FormSection>
            <FormSection title="Bonus və vaxt">
              <p className="text-xs text-muted-foreground">Bütün vaxtlar Bakı vaxtı ilədir.</p>
              <fieldset disabled={!canManage} className="grid min-w-0 gap-4 sm:grid-cols-2">
                <TextField
                  control={form.control}
                  name="reward"
                  label="Bonus"
                  hint="1 bonus 1 AZN-dir. Dəyişiklik artıq göndərilmiş cavablara təsir etmir."
                  required
                  inputMode="decimal"
                />
                <TextField
                  control={form.control}
                  name="maxWinners"
                  label="Neçə müştəri bonus ala bilər"
                  hint="Boş buraxsanız, limit yoxdur."
                  inputMode="numeric"
                />
                <DateTimeField control={form.control} name="opensAt" label="Başlayır" />
                <DateTimeField control={form.control} name="closesAt" label="Bitir" />
              </fieldset>
            </FormSection>
          </div>
          <fieldset disabled={!canManage} className="min-w-0">
            <LookSection
              control={form.control}
              activeHint="Söndürülsə, tapşırıq saytda görünmür."
              onUploading={setUploading}
            />
          </fieldset>
        </div>
      </form>
      {deleting && quest ? (
        <DeleteRecordDialog
          title={quest.title.az}
          conflict="Silinmədi: cavablar var. Tapşırığı silmək əvəzinə gizlədin."
          onDelete={() => deleteRecord(quest.id).unwrap()}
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
