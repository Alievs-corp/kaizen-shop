"use client";

import { UserRemove } from "iconsax-reactjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { useWatch } from "react-hook-form";
import { toast } from "sonner";

import { FormAlert, FormSection, TextField, useZodForm } from "@/components/admin/form";
import { PageHeader } from "@/components/admin/page-header";
import { SelectField } from "@/components/admin/record-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { permissionLabels, permissions } from "@/lib/admin/access";
import {
  accountStatuses,
  accountStatusLabels,
  isStaffField,
  staffConflict,
  staffCreate,
  staffFormSchema,
  staffRoles,
  staffUpdate,
  staffValues,
  type StaffMember,
} from "@/lib/admin/accounts";
import { useCreateStaffMutation, useUpdateStaffMutation } from "@/lib/admin/api/staff";
import { roleLabels } from "@/lib/admin/auth";
import { showSaveError } from "@/lib/admin/save-errors";
import type { Permission } from "@/lib/api/types";

import { RemoveStaffDialog } from "./remove-staff-dialog";

const listPath = "/admin/staff";

function PermissionList({
  value,
  onChange,
}: {
  value: readonly Permission[];
  onChange: (value: Permission[]) => void;
}) {
  const id = useId();
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {permissions.map((permission) => (
        <li key={permission} className="flex items-start gap-3">
          <Checkbox
            id={`${id}-${permission}`}
            checked={value.includes(permission)}
            aria-describedby={`${id}-${permission}-hint`}
            onCheckedChange={(checked) =>
              onChange(permissions.filter((item) => (item === permission ? checked === true : value.includes(item))))
            }
          />
          <div className="flex min-w-0 flex-col gap-1">
            <Label htmlFor={`${id}-${permission}`} className="cursor-pointer leading-5">
              {permissionLabels[permission].label}
            </Label>
            <p id={`${id}-${permission}-hint`} className="text-xs text-muted-foreground">
              {permissionLabels[permission].hint}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function StaffForm({ member, own }: { member: StaffMember | null; own: boolean }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const [createStaff] = useCreateStaffMutation();
  const [updateStaff] = useUpdateStaffMutation();
  const form = useZodForm(staffFormSchema, { defaultValues: staffValues(member) });
  const { isDirty, isSubmitting } = form.formState;
  const [role, granted] = useWatch({ control: form.control, name: ["role", "permissions"] });
  useUnsavedChanges(isDirty);

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      try {
        if (member) {
          form.reset(staffValues(await updateStaff({ id: member.id, body: staffUpdate(values) }).unwrap()));
          toast.success("Dəyişikliklər yadda saxlanıldı.");
        } else {
          await createStaff(staffCreate(values)).unwrap();
          form.reset(values);
          toast.success("Əməkdaş əlavə olundu.");
          router.push(listPath);
        }
      } catch (error) {
        setFormError(staffConflict(error) ?? showSaveError(error, form.setError, isStaffField));
      }
    },
    () => setFormError("Formada səhvlər var. İşarələnmiş sahələri düzəldin."),
  );

  return (
    <>
      <PageHeader
        title={member ? member.name || member.phone : "Yeni əməkdaş"}
        description={
          own
            ? "Bu sizin hesabınızdır. İcazələrinizi yalnız başqa administrator dəyişə bilər."
            : member
              ? "Dəyişikliklər dərhal işə düşür, əməkdaşın yenidən daxil olması lazım deyil."
              : "Əməkdaş bu nömrəyə gələn SMS kodu ilə daxil olacaq. Nömrə müştəriyə aiddirsə, hesabı əməkdaş hesabına çevriləcək."
        }
        actions={
          <>
            {member && !own ? (
              <Button variant="outline" className="text-destructive" onClick={() => setRemoving(true)}>
                <UserRemove />
                Əməkdaşlıqdan çıxar
              </Button>
            ) : null}
            <Button asChild variant="outline">
              <Link href={listPath}>Siyahıya qayıt</Link>
            </Button>
            {own ? null : (
              <Button type="submit" form="staff-form" disabled={isSubmitting}>
                {isSubmitting ? "Saxlanılır" : member ? "Yadda saxla" : "Əlavə et"}
              </Button>
            )}
          </>
        }
      />
      <form id="staff-form" onSubmit={onSubmit} noValidate>
        <fieldset disabled={own} className="flex min-w-0 flex-col gap-4">
          <FormAlert message={formError} />
          <div className="grid items-start gap-4 lg:grid-cols-3">
            <FormSection title="Hesab">
              <TextField
                control={form.control}
                name="phone"
                label="Telefon nömrəsi"
                hint={member ? "Hesabın nömrəsi dəyişdirilmir." : undefined}
                required={!member}
                readOnly={Boolean(member)}
                type="tel"
                autoComplete="off"
                placeholder="+994 50 123 45 67"
              />
              <TextField control={form.control} name="name" label="Ad" required autoComplete="off" />
              <SelectField control={form.control} name="role" label="Rol" options={staffRoles} labels={roleLabels} />
              {member ? (
                <SelectField
                  control={form.control}
                  name="status"
                  label="Status"
                  hint="Bloklanan əməkdaş bütün cihazlardan dərhal çıxarılır."
                  options={accountStatuses}
                  labels={accountStatusLabels}
                />
              ) : null}
            </FormSection>
            <div className="min-w-0 lg:col-span-2">
              <FormSection title="İcazələr">
                {role === "ADMIN" ? (
                  <p className="text-muted-foreground">
                    Administrator bütün bölmələri açır, parametrləri və əməkdaşları idarə edir.
                  </p>
                ) : (
                  <>
                    <p className="text-muted-foreground">
                      Əməkdaş idarə panelini və parametrləri həmişə görür. Digər bölmələri burada seçin.
                    </p>
                    <PermissionList
                      value={granted}
                      onChange={(value) => form.setValue("permissions", value, { shouldDirty: true })}
                    />
                  </>
                )}
              </FormSection>
            </div>
          </div>
        </fieldset>
      </form>
      {removing && member ? (
        <RemoveStaffDialog
          member={member}
          onClose={() => setRemoving(false)}
          onRemoved={() => router.replace(listPath)}
        />
      ) : null}
    </>
  );
}
