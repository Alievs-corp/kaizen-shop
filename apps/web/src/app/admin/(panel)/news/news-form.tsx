"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { DeleteRecordDialog } from "@/components/admin/delete-record-dialog";
import { FormAlert, FormSection, useZodForm } from "@/components/admin/form";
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
import {
  fieldOf,
  newsFormSchema,
  type NewsFormValues,
  newsPayload,
  newsValues,
} from "@/lib/admin/activity";
import type { AdminNews } from "@/lib/admin/activity-types";
import { useCreateNewsMutation, useDeleteNewsMutation, useUpdateNewsMutation } from "@/lib/admin/api/activity";
import { firstLocaleWithError } from "@/lib/admin/fields";
import { formatDateTime } from "@/lib/admin/format";
import { showSaveError } from "@/lib/admin/save-errors";

const listPath = "/admin/news";

const textFields: LocalizedFormField<NewsFormValues>[] = [
  { name: "title", label: "Başlıq", required: true },
  { name: "summary", label: "Qısa mətn", rows: 3 },
  { name: "body", label: "Mətn", required: true, rows: 14 },
];

export function NewsForm({ post, onRemoved }: { post: AdminNews | null; onRemoved: () => void }) {
  const router = useRouter();
  const [openedAt] = useState(() => new Date().toISOString());
  const [locale, setLocale] = useState<ContentLocale>("az");
  const [formError, setFormError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [createRecord] = useCreateNewsMutation();
  const [updateRecord] = useUpdateNewsMutation();
  const [deleteRecord] = useDeleteNewsMutation();
  const form = useZodForm(newsFormSchema, { defaultValues: newsValues(post, openedAt) });
  const { isDirty, isSubmitting, errors } = form.formState;
  useUnsavedChanges(isDirty);

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      const body = newsPayload(values);
      try {
        if (post) {
          const saved = await updateRecord({ id: post.id, body }).unwrap();
          form.reset(newsValues(saved, openedAt));
          toast.success("Dəyişikliklər yadda saxlanıldı.");
        } else {
          await createRecord(body).unwrap();
          form.reset(values);
          toast.success("Xəbər yaradıldı.");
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
        title={post ? post.title.az : "Yeni xəbər"}
        description={post ? `Son dəyişiklik: ${formatDateTime(post.updatedAt)}` : "Ulduzla işarələnmiş sahələr məcburidir."}
        formId="news-form"
        listPath={listPath}
        exists={post !== null}
        saving={isSubmitting}
        uploading={uploading}
        onDelete={() => setDeleting(true)}
      />
      <form id="news-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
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
          </div>
          <LookSection control={form.control} activeHint="Söndürülsə, xəbər saytda görünmür." onUploading={setUploading}>
            <DateTimeField
              control={form.control}
              name="publishedAt"
              label="Dərc tarixi"
              hint="Bakı vaxtı ilə. Gələcək tarix seçsəniz, xəbər həmin vaxt görünəcək."
            />
          </LookSection>
        </div>
      </form>
      {deleting && post ? (
        <DeleteRecordDialog
          title={post.title.az}
          onDelete={() => deleteRecord(post.id).unwrap()}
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
