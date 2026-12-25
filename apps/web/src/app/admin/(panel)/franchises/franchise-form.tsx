"use client";

import { Trash } from "iconsax-reactjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { AccentPicker } from "@/components/admin/accent";
import { FormAlert, FormField, FormSection, TextField, useZodForm } from "@/components/admin/form";
import { contentLocaleLabels, LocaleTabs, type ContentLocale } from "@/components/admin/locale-tabs";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { useCreateFranchiseMutation, useUpdateFranchiseMutation } from "@/lib/admin/api/franchises";
import { firstLocaleWithError } from "@/lib/admin/fields";
import { franchiseFormSchema, franchisePayload, franchiseValues, isFranchiseField } from "@/lib/admin/franchises";
import { showSaveError } from "@/lib/admin/save-errors";
import type { AdminFranchise } from "@/lib/admin/types";

import { DeleteFranchiseDialog } from "./delete-franchise-dialog";

const listPath = "/admin/franchises";

export function FranchiseForm({
  franchise,
  nextSortOrder,
  onRemoved,
}: {
  franchise: AdminFranchise | null;
  nextSortOrder: number;
  onRemoved: () => void;
}) {
  const router = useRouter();
  const [locale, setLocale] = useState<ContentLocale>("az");
  const [formError, setFormError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [createFranchise] = useCreateFranchiseMutation();
  const [updateFranchise] = useUpdateFranchiseMutation();
  const form = useZodForm(franchiseFormSchema, { defaultValues: franchiseValues(franchise, nextSortOrder) });
  const { isDirty, isSubmitting, errors } = form.formState;
  useUnsavedChanges(isDirty);

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      const body = franchisePayload(values);
      try {
        if (franchise) {
          form.reset(franchiseValues(await updateFranchise({ id: franchise.id, body }).unwrap(), nextSortOrder));
          toast.success("Dəyişikliklər yadda saxlanıldı.");
        } else {
          await createFranchise(body).unwrap();
          form.reset(values);
          toast.success("Kainat yaradıldı.");
          router.push(listPath);
        }
      } catch (error) {
        setFormError(showSaveError(error, form.setError, isFranchiseField));
      }
    },
    (invalid) => {
      const failedLocale = firstLocaleWithError(invalid.name);
      if (failedLocale) setLocale(failedLocale);
      setFormError("Formada səhvlər var. İşarələnmiş sahələri düzəldin.");
    },
  );

  return (
    <>
      <PageHeader
        title={franchise ? franchise.name.az : "Yeni kainat"}
        description={franchise ? `Məhsul sayı: ${franchise.productCount}` : "Ulduzla işarələnmiş sahələr məcburidir."}
        actions={
          <>
            {franchise ? (
              <Button variant="outline" className="text-destructive" onClick={() => setDeleting(true)}>
                <Trash />
                Sil
              </Button>
            ) : null}
            <Button asChild variant="outline">
              <Link href={listPath}>Siyahıya qayıt</Link>
            </Button>
            <Button type="submit" form="franchise-form" disabled={isSubmitting}>
              {isSubmitting ? "Saxlanılır" : franchise ? "Yadda saxla" : "Yarat"}
            </Button>
          </>
        }
      />
      <form id="franchise-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormAlert message={formError} />
        <div className="grid items-start gap-4 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
            <FormSection title="Əsas məlumat">
              <LocaleTabs
                value={locale}
                onValueChange={setLocale}
                invalid={{
                  az: Boolean(errors.name?.az),
                  ru: Boolean(errors.name?.ru),
                  en: Boolean(errors.name?.en),
                }}
              >
                {(item) => (
                  <TextField
                    control={form.control}
                    name={`name.${item}`}
                    label={`Ad (${contentLocaleLabels[item]})`}
                    required={item === "az"}
                    hint={item === "az" ? undefined : "Boş qalsa, saytda Azərbaycan dilindəki ad göstəriləcək."}
                    lang={item}
                  />
                )}
              </LocaleTabs>
              <TextField
                control={form.control}
                name="slug"
                label="Slug"
                hint="Saytdakı ünvanın hissəsidir. Boş buraxsanız, Azərbaycan dilindəki addan avtomatik yaradılacaq."
                autoCapitalize="none"
                spellCheck={false}
              />
            </FormSection>
          </div>
          <FormSection title="Görünüş">
            <FormField
              control={form.control}
              name="active"
              label="Saytda göstər"
              hint="Söndürülsə, kainat saytın siyahılarında görünmür."
              render={({ field, id, describedBy }) => (
                <Switch id={id} checked={field.value} onCheckedChange={field.onChange} aria-describedby={describedBy} />
              )}
            />
            <FormField
              control={form.control}
              name="accent"
              label="Vurğu rəngi"
              render={({ field, id, describedBy }) => (
                <AccentPicker id={id} value={field.value} onChange={field.onChange} describedBy={describedBy} />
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
      {deleting && franchise ? (
        <DeleteFranchiseDialog
          franchise={franchise}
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
