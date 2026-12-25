"use client";

import { useState } from "react";
import { toast } from "sonner";

import { FormAlert, FormSection, TextField, useZodForm } from "@/components/admin/form";
import { FormSkeleton } from "@/components/admin/form-skeleton";
import { PageHeader } from "@/components/admin/page-header";
import { ErrorState } from "@/components/admin/states";
import { Button } from "@/components/ui/button";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { describeError } from "@/lib/admin/api/errors";
import { useGetSettingsQuery, useUpdateSettingsMutation } from "@/lib/admin/api/settings";
import { showSaveError } from "@/lib/admin/save-errors";
import { isSettingsField, settingsFormSchema } from "@/lib/admin/settings";
import type { StoreSettings } from "@/lib/api/types";

const links = [
  ["instagramUrl", "Instagram"],
  ["tiktokUrl", "TikTok"],
  ["youtubeUrl", "YouTube"],
  ["telegramUrl", "Telegram"],
  ["whatsappUrl", "WhatsApp"],
] as const;

function SettingsForm({ settings, editable }: { settings: StoreSettings; editable: boolean }) {
  const [formError, setFormError] = useState<string | null>(null);
  const [updateSettings] = useUpdateSettingsMutation();
  const form = useZodForm(settingsFormSchema, { defaultValues: settings });
  const { isDirty, isSubmitting } = form.formState;
  useUnsavedChanges(isDirty);

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      try {
        form.reset(await updateSettings(values).unwrap());
        toast.success("Parametrlər yadda saxlanıldı.");
      } catch (error) {
        setFormError(showSaveError(error, form.setError, isSettingsField));
      }
    },
    () => setFormError("Formada səhvlər var. İşarələnmiş sahələri düzəldin."),
  );

  return (
    <>
      <PageHeader
        title="Parametrlər"
        description={
          editable
            ? "Saytın alt hissəsində görünən əlaqə məlumatları. Boş sahə saytda göstərilmir."
            : "Bu məlumatları yalnız administrator dəyişə bilər."
        }
        actions={
          editable ? (
            <Button type="submit" form="settings-form" disabled={isSubmitting}>
              {isSubmitting ? "Saxlanılır" : "Yadda saxla"}
            </Button>
          ) : null
        }
      />
      <form id="settings-form" onSubmit={onSubmit} noValidate>
        <fieldset disabled={!editable} className="flex min-w-0 flex-col gap-4">
          <FormAlert message={formError} />
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <FormSection title="Əlaqə">
              <TextField control={form.control} name="phone" label="Telefon" type="tel" />
              <TextField control={form.control} name="email" label="E-poçt" type="email" />
              <TextField control={form.control} name="address" label="Ünvan" />
            </FormSection>
            <FormSection title="Sosial şəbəkələr">
              {links.map(([name, label]) => (
                <TextField
                  key={name}
                  control={form.control}
                  name={name}
                  label={label}
                  type="url"
                  placeholder="https://"
                  autoCapitalize="none"
                  spellCheck={false}
                />
              ))}
            </FormSection>
          </div>
        </fieldset>
      </form>
    </>
  );
}

export function SettingsView({ editable }: { editable: boolean }) {
  const { data, error, refetch } = useGetSettingsQuery();
  if (data) return <SettingsForm settings={data} editable={editable} />;
  if (error) return <ErrorState message={describeError(error)} onRetry={() => refetch()} />;
  return <FormSkeleton />;
}
