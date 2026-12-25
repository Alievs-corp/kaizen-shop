"use client";

import { Trash } from "iconsax-reactjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { AccentPicker } from "@/components/admin/accent";
import { FormAlert, FormField, FormSection, TextField, useZodForm } from "@/components/admin/form";
import { ImagesInput } from "@/components/admin/images-input";
import { contentLocaleLabels, LocaleTabs, type ContentLocale } from "@/components/admin/locale-tabs";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { useCreateMysteryBoxMutation, useUpdateMysteryBoxMutation } from "@/lib/admin/api/mystery-boxes";
import { firstLocaleWithError } from "@/lib/admin/fields";
import {
  isMysteryBoxField,
  mysteryBoxFormSchema,
  mysteryBoxPayload,
  mysteryBoxValues,
  seriesText,
} from "@/lib/admin/mystery-boxes";
import { showSaveError } from "@/lib/admin/save-errors";
import type { AdminFranchise, AdminMysteryBox } from "@/lib/admin/types";

import { DeleteBoxDialog } from "./delete-box-dialog";
import { PoolSection } from "./pool-section";

const listPath = "/admin/mystery-box";

const noFranchise = "__none";

export function BoxForm({
  box,
  franchises,
  nextSortOrder,
  onRemoved,
}: {
  box: AdminMysteryBox | null;
  franchises: AdminFranchise[];
  nextSortOrder: number;
  onRemoved: () => void;
}) {
  const router = useRouter();
  const [locale, setLocale] = useState<ContentLocale>("az");
  const [formError, setFormError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [createBox] = useCreateMysteryBoxMutation();
  const [updateBox] = useUpdateMysteryBoxMutation();
  const form = useZodForm(mysteryBoxFormSchema, { defaultValues: mysteryBoxValues(box, nextSortOrder) });
  const { isDirty, isSubmitting, errors } = form.formState;
  useUnsavedChanges(isDirty);

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      const body = mysteryBoxPayload(values);
      try {
        if (box) {
          form.reset(mysteryBoxValues(await updateBox({ id: box.id, body }).unwrap(), nextSortOrder));
          toast.success("Dəyişikliklər yadda saxlanıldı.");
        } else {
          await createBox(body).unwrap();
          form.reset(values);
          toast.success("Qutu yaradıldı.");
          router.push(listPath);
        }
      } catch (error) {
        setFormError(showSaveError(error, form.setError, isMysteryBoxField));
      }
    },
    (invalid) => {
      const failedLocale = firstLocaleWithError({ name: invalid.name, description: invalid.description });
      if (failedLocale) setLocale(failedLocale);
      setFormError("Formada səhvlər var. İşarələnmiş sahələri düzəldin.");
    },
  );

  return (
    <>
      <PageHeader
        title={box ? box.name.az : "Yeni qutu"}
        description={box ? `Satılıb: ${seriesText(box)}` : "Ulduzla işarələnmiş sahələr məcburidir."}
        actions={
          <>
            {box ? (
              <Button variant="outline" className="text-destructive" onClick={() => setDeleting(true)}>
                <Trash />
                Sil
              </Button>
            ) : null}
            <Button asChild variant="outline">
              <Link href={listPath}>Siyahıya qayıt</Link>
            </Button>
            <Button type="submit" form="box-form" disabled={isSubmitting || uploading}>
              {isSubmitting ? "Saxlanılır" : uploading ? "Şəkil yüklənir" : box ? "Yadda saxla" : "Yarat"}
            </Button>
          </>
        }
      />
      <form id="box-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormAlert message={formError} />
        <div className="grid items-start gap-4 lg:grid-cols-3">
          <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
            <FormSection title="Əsas məlumat">
              <LocaleTabs
                value={locale}
                onValueChange={setLocale}
                invalid={{
                  az: Boolean(errors.name?.az ?? errors.description?.az),
                  ru: Boolean(errors.name?.ru ?? errors.description?.ru),
                  en: Boolean(errors.name?.en ?? errors.description?.en),
                }}
              >
                {(item) => (
                  <div className="flex flex-col gap-4">
                    <TextField
                      control={form.control}
                      name={`name.${item}`}
                      label={`Ad (${contentLocaleLabels[item]})`}
                      required={item === "az"}
                      hint={item === "az" ? undefined : "Boş qalsa, saytda Azərbaycan dilindəki ad göstəriləcək."}
                      lang={item}
                    />
                    <FormField
                      control={form.control}
                      name={`description.${item}`}
                      label={`Təsvir (${contentLocaleLabels[item]})`}
                      render={({ field, id, invalid, describedBy }) => (
                        <Textarea
                          {...field}
                          id={id}
                          lang={item}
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
                name="slug"
                label="Slug"
                hint="Saytdakı ünvanın hissəsidir. Boş buraxsanız, Azərbaycan dilindəki addan avtomatik yaradılacaq."
                autoCapitalize="none"
                spellCheck={false}
              />
            </FormSection>
            <FormSection title="Qiymət və seriya">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField control={form.control} name="price" label="Qiymət (₼)" required inputMode="decimal" />
                <TextField
                  control={form.control}
                  name="approximateValue"
                  label="Təxmini dəyər (₼)"
                  hint="Qutudakı məhsulların təxmini ümumi dəyəri. Alıcı bunu görür."
                  required
                  inputMode="decimal"
                />
                <TextField
                  control={form.control}
                  name="itemCount"
                  label="Qutudakı məhsul sayı"
                  required
                  inputMode="numeric"
                />
                <TextField
                  control={form.control}
                  name="seriesLimit"
                  label="Seriya limiti"
                  hint={
                    box && box.soldCount > 0
                      ? `Artıq satılıb: ${box.soldCount}. Boş qalsa, limit yoxdur.`
                      : "Cəmi neçə qutu satıla bilər. Boş qalsa, limit yoxdur."
                  }
                  inputMode="numeric"
                />
              </div>
            </FormSection>
            <PoolSection form={form} />
          </div>
          <FormSection title="Görünüş">
            <FormField
              control={form.control}
              name="active"
              label="Saytda göstər"
              hint="Söndürülsə, qutu saytda görünmür."
              render={({ field, id, describedBy }) => (
                <Switch id={id} checked={field.value} onCheckedChange={field.onChange} aria-describedby={describedBy} />
              )}
            />
            <FormField
              control={form.control}
              name="franchiseId"
              label="Mövzu"
              hint="Qutunun aid olduğu anime kainatı."
              render={({ field, id, invalid, describedBy }) => (
                <Select
                  value={field.value || noFranchise}
                  onValueChange={(value) => field.onChange(value === noFranchise ? "" : value)}
                >
                  <SelectTrigger
                    id={id}
                    className="w-full"
                    onBlur={field.onBlur}
                    aria-invalid={invalid}
                    aria-describedby={describedBy}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={noFranchise}>Qarışıq</SelectItem>
                    {franchises.map((franchise) => (
                      <SelectItem key={franchise.id} value={franchise.id}>
                        {franchise.name.az}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
            <FormField
              control={form.control}
              name="images"
              label="Şəkil"
              hint="JPEG, PNG və ya WebP, ən çox 8 MB."
              render={({ field, id, describedBy }) => (
                <ImagesInput
                  id={id}
                  value={field.value}
                  max={1}
                  onAdd={(url) => form.setValue("images", [url], { shouldDirty: true, shouldValidate: true })}
                  onChange={field.onChange}
                  onBusyChange={setUploading}
                  describedBy={describedBy}
                />
              )}
            />
          </FormSection>
        </div>
      </form>
      {deleting && box ? (
        <DeleteBoxDialog
          box={box}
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
