"use client";

import { Shop } from "iconsax-reactjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { FormAlert, FormSection, TextField, useZodForm } from "@/components/admin/form";
import { FormSkeleton } from "@/components/admin/form-skeleton";
import { PageHeader } from "@/components/admin/page-header";
import { SwitchField } from "@/components/admin/record-form";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { Button } from "@/components/ui/button";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { fieldOf } from "@/lib/admin/activity";
import { describeError, isAdminApiError } from "@/lib/admin/api/errors";
import { useCreateSellerMutation, useGetSellerQuery, useUpdateSellerMutation } from "@/lib/admin/api/sellers";
import { formatCount } from "@/lib/admin/format";
import { showSaveError } from "@/lib/admin/save-errors";
import {
  sellerAccountPath,
  sellerConflict,
  sellerCreate,
  sellerCreateSchema,
  sellerProductsPath,
  sellerUpdate,
  sellerUpdateSchema,
  type AdminSeller,
} from "@/lib/admin/sellers";

const listPath = "/admin/sellers";

const invalidForm = "Formada səhvlər var. İşarələnmiş sahələri düzəldin.";

function BackButton() {
  return (
    <Button asChild variant="outline">
      <Link href={listPath}>Siyahıya qayıt</Link>
    </Button>
  );
}

export function SellerCreateForm() {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [createSeller] = useCreateSellerMutation();
  const form = useZodForm(sellerCreateSchema, { defaultValues: { phone: "", name: "", commissionPercent: "" } });
  const { isDirty, isSubmitting } = form.formState;
  useUnsavedChanges(isDirty);

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      try {
        await createSeller(sellerCreate(values)).unwrap();
        form.reset(values);
        toast.success("Satıcı əlavə olundu.");
        router.push(listPath);
      } catch (error) {
        const isField = (path: string) => ["phone", "name", "commissionPercent"].includes(path);
        setFormError(sellerConflict(error) ?? showSaveError(error, form.setError, isField));
      }
    },
    () => setFormError(invalidForm),
  );

  return (
    <>
      <PageHeader
        title="Yeni satıcı"
        description="Satıcı bu nömrəyə gələn SMS kodu ilə admin panelinə daxil olacaq. Nömrə müştəriyə aiddirsə, hesabı satıcı hesabına çevriləcək."
        actions={
          <>
            <BackButton />
            <Button type="submit" form="seller-form" disabled={isSubmitting}>
              {isSubmitting ? "Saxlanılır" : "Əlavə et"}
            </Button>
          </>
        }
      />
      <form id="seller-form" onSubmit={onSubmit} noValidate className="flex max-w-xl flex-col gap-4">
        <FormAlert message={formError} />
        <FormSection title="Mağaza">
          <TextField control={form.control} name="name" label="Mağazanın adı" required autoComplete="off" />
          <TextField
            control={form.control}
            name="phone"
            label="Sahibinin telefon nömrəsi"
            required
            type="tel"
            autoComplete="off"
            placeholder="+994 50 123 45 67"
          />
          <TextField
            control={form.control}
            name="commissionPercent"
            label="Komissiya (%)"
            hint="Boş qalsa, kateqoriyanın və ya ümumi faiz işləyir. Dəyişiklik yalnız yeni sifarişlərə aiddir."
            inputMode="decimal"
            autoComplete="off"
          />
        </FormSection>
      </form>
    </>
  );
}

function formValues({ name, active, commissionPercent }: AdminSeller) {
  return { name, active, commissionPercent: commissionPercent ?? "" };
}

function SellerUpdateForm({ seller }: { seller: AdminSeller }) {
  const [formError, setFormError] = useState<string | null>(null);
  const [updateSeller] = useUpdateSellerMutation();
  const form = useZodForm(sellerUpdateSchema, { defaultValues: formValues(seller) });
  const { isDirty, isSubmitting } = form.formState;
  useUnsavedChanges(isDirty);

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      try {
        form.reset(formValues(await updateSeller({ id: seller.id, body: sellerUpdate(values) }).unwrap()));
        toast.success("Dəyişikliklər yadda saxlanıldı.");
      } catch (error) {
        setFormError(showSaveError(error, form.setError, fieldOf(values)));
      }
    },
    () => setFormError(invalidForm),
  );

  return (
    <>
      <PageHeader
        title={seller.name}
        description="Dəyişikliklər dərhal işə düşür."
        actions={
          <>
            <BackButton />
            <Button type="submit" form="seller-form" disabled={isSubmitting}>
              {isSubmitting ? "Saxlanılır" : "Yadda saxla"}
            </Button>
          </>
        }
      />
      <form id="seller-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormAlert message={formError} />
        <div className="grid items-start gap-4 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
            <FormSection title="Mağaza">
              <TextField control={form.control} name="name" label="Mağazanın adı" required autoComplete="off" />
              <SwitchField
                control={form.control}
                name="active"
                label="Aktiv"
                hint="Söndürülsə, satıcı öz məhsul və sifarişlərini aça bilmir. Məhsulları saytda qalır, onları ayrıca arxivləmək olar."
              />
              <TextField
                control={form.control}
                name="commissionPercent"
                label="Komissiya (%)"
                hint="Boş qalsa, kateqoriyanın və ya ümumi faiz işləyir. Dəyişiklik yalnız yeni sifarişlərə aiddir."
                inputMode="decimal"
                autoComplete="off"
              />
            </FormSection>
          </div>
          <FormSection title="Hesab">
            <div>
              <p className="text-xs text-muted-foreground">Sahibi</p>
              <p className="font-bold break-words">{seller.owner?.name || "Ad yazılmayıb"}</p>
              <p className="tabular-nums">{seller.owner?.phone}</p>
            </div>
            <Button asChild variant="outline">
              <Link href={sellerAccountPath(seller.id)}>Hesablaşma</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={sellerProductsPath(seller.id)}>{`Məhsulları (${formatCount(seller.productCount)})`}</Link>
            </Button>
          </FormSection>
        </div>
      </form>
    </>
  );
}

export function SellerEditor({ id }: { id: string }) {
  const { data, error, refetch } = useGetSellerQuery(id, { refetchOnMountOrArgChange: true });

  if (data) return <SellerUpdateForm key={data.id} seller={data} />;
  if (isAdminApiError(error) && (error.status === 404 || error.status === 400)) {
    return <EmptyState icon={Shop} title="Satıcı tapılmadı" action={<BackButton />} />;
  }
  return error ? <ErrorState message={describeError(error)} onRetry={() => refetch()} /> : <FormSkeleton />;
}
