"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ComponentProps } from "react";
import { toast } from "sonner";

import { FormAlert, FormField, FormSection, TextField, useZodForm } from "@/components/admin/form";
import type { ContentLocale } from "@/components/admin/locale-tabs";
import { PageHeader } from "@/components/admin/page-header";
import { useViewer } from "@/components/admin/viewer";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { useCreateProductMutation, useUpdateProductMutation } from "@/lib/admin/api/products";
import { useGetAllSellersQuery } from "@/lib/admin/api/sellers";
import { categoryOptions } from "@/lib/admin/categories";
import { firstLocaleWithError } from "@/lib/admin/fields";
import { formatDateTime } from "@/lib/admin/format";
import {
  isProductField,
  productFormSchema,
  productPayload,
  productValues,
} from "@/lib/admin/product-form";
import { productStatuses, productStatusLabels } from "@/lib/admin/products";
import { showSaveError } from "@/lib/admin/save-errors";
import { sellerChoices } from "@/lib/admin/sellers";
import type { AdminCategory, AdminFranchise, AdminProduct, SellerRef } from "@/lib/admin/types";

import { ProductContent, ProductSelect } from "./product-content";

const listPath = "/admin/products";

function SellerField({ form, seller }: { form: ComponentProps<typeof ProductSelect>["form"]; seller: SellerRef | null }) {
  const editable = useViewer().role === "ADMIN";
  const { data, error } = useGetAllSellersQuery(undefined, { skip: !editable });

  if (!editable) {
    return (
      <div className="flex flex-col gap-1.5">
        <p className="font-bold">Satıcı</p>
        <p className="break-words">{seller?.name ?? "Kaizen"}</p>
        <p className="text-xs text-muted-foreground">Satıcını yalnız administrator dəyişə bilər.</p>
      </div>
    );
  }
  return (
    <ProductSelect
      form={form}
      name="sellerId"
      label="Satıcı"
      options={sellerChoices(data ?? [], seller)}
      emptyLabel="Kaizen"
      hint={error ? "Satıcıların siyahısı açılmadı. Səhifəni yeniləyin." : "Köhnə satışlar əvvəlki satıcıda qalır."}
    />
  );
}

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
  const { isDirty, isSubmitting } = form.formState;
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
          <ProductContent form={form} locale={locale} onLocaleChange={setLocale} onUploading={setUploading}>
            <TextField
              control={form.control}
              name="slug"
              label="Slug"
              hint="Saytdakı ünvanın hissəsidir. Boş buraxsanız, Azərbaycan dilindəki addan avtomatik yaradılacaq."
              autoCapitalize="none"
              spellCheck={false}
            />
          </ProductContent>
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
            <ProductSelect
              form={form}
              name="categoryId"
              label="Kateqoriya"
              options={categoryOptions(categories, (item) => item.id)}
              required
            />
            <ProductSelect
              form={form}
              name="franchiseId"
              label="Anime kainatı"
              options={franchises.map((franchise) => ({ value: franchise.id, label: franchise.name.az }))}
              emptyLabel="Kainat yoxdur"
            />
            <SellerField form={form} seller={product?.seller ?? null} />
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
