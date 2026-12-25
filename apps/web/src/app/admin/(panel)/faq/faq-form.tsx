"use client";

import { Trash } from "iconsax-reactjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { FormAlert, FormField, FormSection, TextField, useZodForm } from "@/components/admin/form";
import { contentLocaleLabels, LocaleTabs, type ContentLocale } from "@/components/admin/locale-tabs";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { useCreateFaqMutation, useUpdateFaqMutation } from "@/lib/admin/api/faq";
import { faqFormSchema, faqPayload, faqValues, isFaqField, type AdminFaqEntry } from "@/lib/admin/faq";
import { firstLocaleWithError } from "@/lib/admin/fields";
import { showSaveError } from "@/lib/admin/save-errors";

import { DeleteFaqDialog } from "./delete-faq-dialog";

const listPath = "/admin/faq";

const fallbackHint = "Boş qalsa, saytda Azərbaycan dilindəki mətn göstəriləcək.";

export function FaqForm({
  entry,
  nextSortOrder,
  onRemoved,
}: {
  entry: AdminFaqEntry | null;
  nextSortOrder: number;
  onRemoved: () => void;
}) {
  const router = useRouter();
  const [locale, setLocale] = useState<ContentLocale>("az");
  const [formError, setFormError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [createFaq] = useCreateFaqMutation();
  const [updateFaq] = useUpdateFaqMutation();
  const form = useZodForm(faqFormSchema, { defaultValues: faqValues(entry, nextSortOrder) });
  const { isDirty, isSubmitting, errors } = form.formState;
  useUnsavedChanges(isDirty);

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      const body = faqPayload(values);
      try {
        if (entry) {
          form.reset(faqValues(await updateFaq({ id: entry.id, body }).unwrap(), nextSortOrder));
          toast.success("Dəyişikliklər yadda saxlanıldı.");
        } else {
          await createFaq(body).unwrap();
          form.reset(values);
          toast.success("Sual yaradıldı.");
          router.push(listPath);
        }
      } catch (error) {
        setFormError(showSaveError(error, form.setError, isFaqField));
      }
    },
    (invalid) => {
      const failedLocale = firstLocaleWithError(invalid.question) ?? firstLocaleWithError(invalid.answer);
      if (failedLocale) setLocale(failedLocale);
      setFormError("Formada səhvlər var. İşarələnmiş sahələri düzəldin.");
    },
  );

  return (
    <>
      <PageHeader
        title={entry ? "Sualın redaktəsi" : "Yeni sual"}
        description="Köməkçi hazır cavabları buradan götürür. Ulduzla işarələnmiş sahələr məcburidir."
        actions={
          <>
            {entry ? (
              <Button variant="outline" className="text-destructive" onClick={() => setDeleting(true)}>
                <Trash />
                Sil
              </Button>
            ) : null}
            <Button asChild variant="outline">
              <Link href={listPath}>Siyahıya qayıt</Link>
            </Button>
            <Button type="submit" form="faq-form" disabled={isSubmitting}>
              {isSubmitting ? "Saxlanılır" : entry ? "Yadda saxla" : "Yarat"}
            </Button>
          </>
        }
      />
      <form id="faq-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormAlert message={formError} />
        <div className="grid items-start gap-4 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
            <FormSection title="Sual və cavab">
              <LocaleTabs
                value={locale}
                onValueChange={setLocale}
                invalid={{
                  az: Boolean(errors.question?.az ?? errors.answer?.az),
                  ru: Boolean(errors.question?.ru ?? errors.answer?.ru),
                  en: Boolean(errors.question?.en ?? errors.answer?.en),
                }}
              >
                {(item) => (
                  <div className="flex flex-col gap-4">
                    <TextField
                      control={form.control}
                      name={`question.${item}`}
                      label={`Sual (${contentLocaleLabels[item]})`}
                      required={item === "az"}
                      hint={item === "az" ? undefined : fallbackHint}
                      lang={item}
                    />
                    <FormField
                      control={form.control}
                      name={`answer.${item}`}
                      label={`Cavab (${contentLocaleLabels[item]})`}
                      required={item === "az"}
                      hint={
                        item === "az"
                          ? "Məhsul qiymətini və stoku yazmayın: köməkçi onları kataloqdan özü oxuyur."
                          : fallbackHint
                      }
                      render={({ field, id, invalid, describedBy }) => (
                        <Textarea
                          {...field}
                          id={id}
                          lang={item}
                          className="min-h-40"
                          aria-invalid={invalid}
                          aria-describedby={describedBy}
                        />
                      )}
                    />
                  </div>
                )}
              </LocaleTabs>
              <TextField
                control={form.control}
                name="keywords"
                label="Açar sözlər"
                hint="Müştərilərin bu sualı verəndə işlətdiyi başqa sözlər, istənilən dildə. Vergüllə ayırın."
              />
            </FormSection>
          </div>
          <FormSection title="Görünüş">
            <FormField
              control={form.control}
              name="active"
              label="Saytda göstər"
              hint="Söndürülsə, sual saytda görünmür və köməkçi onu işlətmir."
              render={({ field, id, describedBy }) => (
                <Switch id={id} checked={field.value} onCheckedChange={field.onChange} aria-describedby={describedBy} />
              )}
            />
            <TextField
              control={form.control}
              name="sortOrder"
              label="Sıra"
              hint="Kiçik rəqəm əvvəldə göstərilir."
              required
              inputMode="numeric"
            />
          </FormSection>
        </div>
      </form>
      {deleting && entry ? (
        <DeleteFaqDialog
          entry={entry}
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
