"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { FormAlert, FormSection, useZodForm } from "@/components/admin/form";
import type { ContentLocale } from "@/components/admin/locale-tabs";
import { PageHeader } from "@/components/admin/page-header";
import { ProductStatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { useCreateSellerProductMutation, useUpdateSellerProductMutation } from "@/lib/admin/api/seller-area";
import { categoryOptions } from "@/lib/admin/categories";
import { firstLocaleWithError } from "@/lib/admin/fields";
import { formatDateTime } from "@/lib/admin/format";
import { isProductField, productFormSchema } from "@/lib/admin/product-form";
import { showSaveError } from "@/lib/admin/save-errors";
import {
  describeSellerError,
  isSellerInactive,
  sellerProductPayload,
  sellerProductValues,
  withCurrentOption,
  type SellerProduct,
} from "@/lib/admin/seller-area";
import type { Category, Franchise } from "@/lib/api/types";

import { ProductContent, ProductSelect } from "../../products/product-content";

const listPath = "/admin/seller/products";

const hidden = "Hazırkı seçim (saytda gizlidir)";

export function SellerProductForm({
  product,
  categories,
  franchises,
}: {
  product: SellerProduct | null;
  categories: Category[];
  franchises: Franchise[];
}) {
  const router = useRouter();
  const [locale, setLocale] = useState<ContentLocale>("az");
  const [formError, setFormError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [createProduct] = useCreateSellerProductMutation();
  const [updateProduct] = useUpdateSellerProductMutation();
  const form = useZodForm(productFormSchema, { defaultValues: sellerProductValues(product) });
  const { isDirty, isSubmitting, errors } = form.formState;
  useUnsavedChanges(isDirty);

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      const body = sellerProductPayload(values);
      try {
        if (product) {
          form.reset(sellerProductValues(await updateProduct({ id: product.id, body }).unwrap()));
          toast.success("Dəyişikliklər yadda saxlanıldı.");
        } else {
          const created = await createProduct(body).unwrap();
          form.reset(values);
          toast.success("Məhsul qaralama kimi yaradıldı.");
          router.replace(`${listPath}/${created.id}`);
        }
      } catch (error) {
        setFormError(
          isSellerInactive(error) ? describeSellerError(error) : showSaveError(error, form.setError, isProductField),
        );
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
          <ProductContent form={form} locale={locale} onLocaleChange={setLocale} onUploading={setUploading} />
          <FormSection title="Yerləşdirmə">
            <div className="flex flex-col items-start gap-1.5">
              <p className="font-bold">Status</p>
              <ProductStatusBadge status={product?.status ?? "DRAFT"} />
              <p className="text-xs text-muted-foreground">
                {product?.status === "ACTIVE"
                  ? "Məhsul saytdadır, dəyişiklikləriniz müştərilərə dərhal görünür."
                  : "Məhsulu saytda yalnız Kaizen komandası yayımlayır."}
              </p>
              {errors.status ? (
                <p role="alert" className="text-xs font-bold text-destructive">
                  {errors.status.message}
                </p>
              ) : null}
            </div>
            <ProductSelect
              form={form}
              name="categoryId"
              label="Kateqoriya"
              options={withCurrentOption(
                categoryOptions(categories, (item) => item.id),
                product?.categoryId ?? "",
                hidden,
              )}
              required
            />
            <ProductSelect
              form={form}
              name="franchiseId"
              label="Anime kainatı"
              options={withCurrentOption(
                franchises.map(({ id, name }) => ({ value: id, label: name })),
                product?.franchiseId ?? "",
                hidden,
              )}
              emptyLabel="Kainat yoxdur"
            />
          </FormSection>
        </div>
      </form>
    </>
  );
}
