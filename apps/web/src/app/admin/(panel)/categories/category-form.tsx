"use client";

import { Trash } from "iconsax-reactjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { AccentPicker } from "@/components/admin/accent";
import { FormAlert, FormField, FormSection, useZodForm } from "@/components/admin/form";
import { ImagesInput } from "@/components/admin/images-input";
import { contentLocaleLabels, contentLocales, LocaleTabs, type ContentLocale } from "@/components/admin/locale-tabs";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { useCreateCategoryMutation, useUpdateCategoryMutation } from "@/lib/admin/api/categories";
import { describeError, isAdminApiError } from "@/lib/admin/api/errors";
import {
  categoryFormSchema,
  excludedParentIds,
  mapFieldErrors,
  saveErrorFields,
  toFormValues,
  toPayload,
} from "@/lib/admin/categories";
import type { AdminCategory } from "@/lib/admin/types";

import { DeleteCategoryDialog } from "./delete-category-dialog";

const listPath = "/admin/categories";

const noParent = "__none";

export function CategoryForm({
  category,
  categories,
  onRemoved,
}: {
  category: AdminCategory | null;
  categories: AdminCategory[];
  onRemoved: () => void;
}) {
  const router = useRouter();
  const [locale, setLocale] = useState<ContentLocale>("az");
  const [formError, setFormError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [createCategory] = useCreateCategoryMutation();
  const [updateCategory] = useUpdateCategoryMutation();
  const nextSortOrder = categories.reduce((highest, item) => Math.max(highest, item.sortOrder), 0) + 1;
  const form = useZodForm(categoryFormSchema, { defaultValues: toFormValues(category, nextSortOrder) });
  const { isDirty, isSubmitting, errors } = form.formState;
  useUnsavedChanges(isDirty);

  const excluded = category ? excludedParentIds(categories, category.id) : new Set<string>();
  const parents = categories
    .filter((item) => !excluded.has(item.id))
    .sort((left, right) => left.name.az.localeCompare(right.name.az, "az"));

  function showServerError(error: unknown) {
    if (isAdminApiError(error)) {
      const { mapped, unmapped } = mapFieldErrors(saveErrorFields(error));
      for (const [field, message] of mapped) form.setError(field, { type: "server", message });
      const failedLocale = contentLocales.find((item) => mapped.some(([field]) => field === `name.${item}`));
      if (failedLocale) setLocale(failedLocale);
      if (mapped.length > 0 || unmapped.length > 0) {
        setFormError(["Server bəzi sahələri qəbul etmədi.", ...unmapped].join(" "));
        return;
      }
    }
    setFormError(describeError(error));
  }

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      const body = toPayload(values);
      try {
        if (category) {
          const saved = await updateCategory({ id: category.id, body }).unwrap();
          form.reset({ ...values, slug: saved?.slug ?? values.slug });
          toast.success("Dəyişikliklər yadda saxlanıldı.");
        } else {
          await createCategory(body).unwrap();
          form.reset(values);
          toast.success("Kateqoriya yaradıldı.");
          router.push(listPath);
        }
      } catch (error) {
        showServerError(error);
      }
    },
    (invalid) => {
      const failedLocale = contentLocales.find((item) => invalid.name?.[item]);
      if (failedLocale) setLocale(failedLocale);
      setFormError("Formada səhvlər var. İşarələnmiş sahələri düzəldin.");
    },
  );

  return (
    <>
      <PageHeader
        title={category ? category.name.az : "Yeni kateqoriya"}
        description={category ? `Məhsul sayı: ${category.productCount}` : "Ulduzla işarələnmiş sahələr məcburidir."}
        actions={
          <>
            {category ? (
              <Button variant="outline" className="text-destructive" onClick={() => setDeleting(true)}>
                <Trash />
                Sil
              </Button>
            ) : null}
            <Button asChild variant="outline">
              <Link href={listPath}>Siyahıya qayıt</Link>
            </Button>
            <Button type="submit" form="category-form" disabled={isSubmitting || uploading}>
              {isSubmitting ? "Saxlanılır" : category ? "Yadda saxla" : "Yarat"}
            </Button>
          </>
        }
      />
      <form id="category-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormAlert message={formError} />
        <div className="grid items-start gap-4 lg:grid-cols-3">
          <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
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
                  <FormField
                    control={form.control}
                    name={`name.${item}`}
                    label={`Ad (${contentLocaleLabels[item]})`}
                    required={item === "az"}
                    hint={item === "az" ? undefined : "Boş qalsa, saytda Azərbaycan dilindəki ad göstəriləcək."}
                    render={({ field, id, invalid, describedBy }) => (
                      <Input
                        {...field}
                        id={id}
                        lang={item}
                        aria-invalid={invalid}
                        aria-describedby={describedBy}
                      />
                    )}
                  />
                )}
              </LocaleTabs>
              <FormField
                control={form.control}
                name="slug"
                label="Slug"
                hint="Saytdakı ünvanın hissəsidir. Boş buraxsanız, Azərbaycan dilindəki addan avtomatik yaradılacaq."
                render={({ field, id, invalid, describedBy }) => (
                  <Input
                    {...field}
                    id={id}
                    autoCapitalize="none"
                    spellCheck={false}
                    aria-invalid={invalid}
                    aria-describedby={describedBy}
                  />
                )}
              />
              <FormField
                control={form.control}
                name="parentId"
                label="Üst kateqoriya"
                render={({ field, id, invalid, describedBy }) => (
                  <Select
                    value={field.value || noParent}
                    onValueChange={(value) => field.onChange(value === noParent ? "" : value)}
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
                      <SelectItem value={noParent}>Üst kateqoriya yoxdur</SelectItem>
                      {parents.map((parent) => (
                        <SelectItem key={parent.id} value={parent.id}>
                          {parent.name.az}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormSection>
          </div>
          <FormSection title="Görünüş">
            <FormField
              control={form.control}
              name="active"
              label="Saytda göstər"
              hint="Söndürülsə, kateqoriya kataloqda görünmür."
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
            <FormField
              control={form.control}
              name="sortOrder"
              label="Sıra"
              hint="Kiçik rəqəm əvvəldə göstərilir."
              required
              render={({ field, id, invalid, describedBy }) => (
                <Input {...field} id={id} inputMode="numeric" aria-invalid={invalid} aria-describedby={describedBy} />
              )}
            />
            <FormField
              control={form.control}
              name="imageUrl"
              label="Şəkil"
              hint="JPEG, PNG və ya WebP, ən çox 8 MB. Boş qala bilər."
              render={({ field, id, describedBy }) => (
                <ImagesInput
                  id={id}
                  value={field.value ? [field.value] : []}
                  max={1}
                  onAdd={field.onChange}
                  onChange={(images) => field.onChange(images[0] ?? "")}
                  onBusyChange={setUploading}
                  describedBy={describedBy}
                />
              )}
            />
          </FormSection>
        </div>
      </form>
      {deleting && category ? (
        <DeleteCategoryDialog
          category={category}
          categories={categories}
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
