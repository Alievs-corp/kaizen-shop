"use client";

import { Trash } from "iconsax-reactjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { FormAlert, FormField, FormSection, TextField, useZodForm } from "@/components/admin/form";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { useCreateBranchMutation, useUpdateBranchMutation } from "@/lib/admin/api/branches";
import { branchFormSchema, branchPayload, branchValues, isBranchField } from "@/lib/admin/branches";
import { showSaveError } from "@/lib/admin/save-errors";
import type { AdminBranch } from "@/lib/admin/types";

import { DeleteBranchDialog } from "./delete-branch-dialog";

const listPath = "/admin/branches";

export function BranchForm({
  branch,
  nextSortOrder,
  onRemoved,
}: {
  branch: AdminBranch | null;
  nextSortOrder: number;
  onRemoved: () => void;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [createBranch] = useCreateBranchMutation();
  const [updateBranch] = useUpdateBranchMutation();
  const form = useZodForm(branchFormSchema, { defaultValues: branchValues(branch, nextSortOrder) });
  const { isDirty, isSubmitting } = form.formState;
  useUnsavedChanges(isDirty);

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      const body = branchPayload(values);
      try {
        if (branch) {
          form.reset(branchValues(await updateBranch({ id: branch.id, body }).unwrap(), nextSortOrder));
          toast.success("Dəyişikliklər yadda saxlanıldı.");
        } else {
          await createBranch(body).unwrap();
          form.reset(values);
          toast.success("Filial yaradıldı.");
          router.push(listPath);
        }
      } catch (error) {
        setFormError(showSaveError(error, form.setError, isBranchField));
      }
    },
    () => setFormError("Formada səhvlər var. İşarələnmiş sahələri düzəldin."),
  );

  return (
    <>
      <PageHeader
        title={branch ? branch.name : "Yeni filial"}
        description="Ulduzla işarələnmiş sahələr məcburidir."
        actions={
          <>
            {branch ? (
              <Button variant="outline" className="text-destructive" onClick={() => setDeleting(true)}>
                <Trash />
                Sil
              </Button>
            ) : null}
            <Button asChild variant="outline">
              <Link href={listPath}>Siyahıya qayıt</Link>
            </Button>
            <Button type="submit" form="branch-form" disabled={isSubmitting}>
              {isSubmitting ? "Saxlanılır" : branch ? "Yadda saxla" : "Yarat"}
            </Button>
          </>
        }
      />
      <form id="branch-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormAlert message={formError} />
        <div className="grid items-start gap-4 lg:grid-cols-3">
          <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
            <FormSection title="Əsas məlumat">
              <TextField control={form.control} name="name" label="Ad" required />
              <div className="grid gap-4 sm:grid-cols-3">
                <TextField control={form.control} name="city" label="Şəhər" required />
                <TextField control={form.control} name="address" label="Ünvan" className="sm:col-span-2" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField control={form.control} name="phone" label="Telefon" type="tel" />
                <TextField control={form.control} name="openingHours" label="İş saatları" placeholder="10:00-21:00" />
              </div>
            </FormSection>
            <FormSection title="Xəritədəki yeri">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  control={form.control}
                  name="latitude"
                  label="Enlik"
                  hint="Məsələn 40.377700"
                  required
                  inputMode="decimal"
                />
                <TextField
                  control={form.control}
                  name="longitude"
                  label="Uzunluq"
                  hint="Məsələn 49.892000"
                  required
                  inputMode="decimal"
                />
              </div>
            </FormSection>
          </div>
          <FormSection title="Görünüş">
            <FormField
              control={form.control}
              name="active"
              label="Saytda göstər"
              hint="Söndürülsə, filial saytda görünmür."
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
      {deleting && branch ? (
        <DeleteBranchDialog
          branch={branch}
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
