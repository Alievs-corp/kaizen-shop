"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { FormAlert, FormField, FormSection, TextField, useZodForm } from "@/components/admin/form";
import { ImagesInput } from "@/components/admin/images-input";
import { contentLocaleLabels, LocaleTabs, type ContentLocale } from "@/components/admin/locale-tabs";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { useCreateProductMutation, useUpdateProductMutation } from "@/lib/admin/api/products";
import { categoryOptions } from "@/lib/admin/categories";
import { firstLocaleWithError } from "@/lib/admin/fields";
import { formatDateTime } from "@/lib/admin/format";
import {
  isProductField,
  maxImages,
  productFormSchema,
  productPayload,
  productValues,
} from "@/lib/admin/product-form";
import { productStatuses, productStatusLabels } from "@/lib/admin/products";
import { showSaveError } from "@/lib/admin/save-errors";
import type { AdminCategory, AdminFranchise, AdminProduct } from "@/lib/admin/types";

import { AttributesSection } from "./attributes-section";
import { VariantsSection } from "./variants-section";

const listPath = "/admin/products";

const noFranchise = "__none";

export function ProductForm({
  product,
  categories,
  franchises,
}: {
  product: AdminProduct | null;
  categories: AdminCategory[];
  franchises: AdminFranchise[];
}) {
  const router = useRouter();
  const [locale, setLocale] = useState<ContentLocale>("az");
  const [formError, setFormError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [createProduct] = useCreateProductMutation();
  const [updateProduct] = useUpdateProductMutation();
  const form = useZodForm(productFormSchema, { defaultValues: productValues(product) });
  const { isDirty, isSubmitting, errors } = form.formState;
  useUnsavedChanges(isDirty);

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      const body = productPayload(values);
      try {
        if (product) {
          form.reset(productValues(await updateProduct({ id: product.id, body }).unwrap()));
          toast.success("Dəyişikliklər yadda saxlanıldı.");
        } else {
          const created = await createProduct(body).unwrap();
          form.reset(values);
          toast.success("Məhsul yaradıldı.");
          router.replace(`${listPath}/${created.id}`);
        }
      } catch (error) {
        setFormError(showSaveError(error, form.setError, isProductField));
      }
    },
    (invalid) => {
      const failedLocale = firstLocaleWithError(invalid);
      if (failedLocale) setLocale(failedLocale);
      setFormError("Formada səhvlər var. İşarələnmiş sahələri düzəldin.");
    },
  );

  return (
    <>
      <PageHeader
        title={product ? product.name.az : "Yeni məhsul"}
        description={
          product ? `Son dəyişiklik: ${formatDateTime(product.updatedAt)}` : "Ulduzla işarələnmiş sahələr məcburidir."
        }
        actions={
          <>
            <Button asChild variant="outline">
              <Link href={listPath}>Siyahıya qayıt</Link>
            </Button>
            <Button type="submit" form="product-form" disabled={isSubmitting || uploading}>
              {isSubmitting ? "Saxlanılır" : uploading ? "Şəkil yüklənir" : product ? "Yadda saxla" : "Yarat"}
            </Button>
          </>
        }
      />
      <form id="product-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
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
            <FormSection title="Şəkillər">
              <FormField
                control={form.control}
                name="images"
                label="Məhsulun şəkilləri"
                hint={`Birinci şəkil kataloqda görünür. JPEG, PNG və ya WebP, hər biri ən çox 8 MB, cəmi ${maxImages} şəkil.`}
                render={({ field, id, describedBy }) => (
                  <ImagesInput
                    id={id}
                    value={field.value}
                    max={maxImages}
                    onAdd={(url) =>
                      form.setValue("images", [...form.getValues("images"), url], {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                    onChange={field.onChange}
                    onBusyChange={setUploading}
                    describedBy={describedBy}
                  />
                )}
              />
            </FormSection>
            <VariantsSection form={form} locale={locale} onLocaleChange={setLocale} />
            <AttributesSection form={form} locale={locale} onLocaleChange={setLocale} />
          </div>
          <FormSection title="Yerləşdirmə">
            <FormField
              control={form.control}
              name="status"
              label="Status"
              hint="Yalnız aktiv məhsul saytda görünür."
              render={({ field, id, invalid, describedBy }) => (
                <Select value={field.value} onValueChange={field.onChange}>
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
                    {productStatuses.map((status) => (
                      <SelectItem key={status} value={status}>
                        {productStatusLabels[status]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            <FormField
              control={form.control}
              name="categoryId"
              label="Kateqoriya"
              required
              render={({ field, id, invalid, describedBy }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger
                    id={id}
                    className="w-full"
                    onBlur={field.onBlur}
                    aria-invalid={invalid}
                    aria-describedby={describedBy}
                  >
                    <SelectValue placeholder="Seçin" />
                  </SelectTrigger>
                  <SelectContent>
                    {categoryOptions(categories, (item) => item.id).map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            <FormField
              control={form.control}
              name="franchiseId"
              label="Anime kainatı"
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
                    <SelectItem value={noFranchise}>Kainat yoxdur</SelectItem>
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
              name="isNew"
              label="Yeni məhsul"
              hint="Saytda «Yeni» nişanı göstərilir."
              render={({ field, id, describedBy }) => (
                <Switch id={id} checked={field.value} onCheckedChange={field.onChange} aria-describedby={describedBy} />
              )}
            />
          </FormSection>
        </div>
      </form>
    </>
  );
}
