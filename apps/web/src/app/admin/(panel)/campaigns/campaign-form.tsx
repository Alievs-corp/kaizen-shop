"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useWatch } from "react-hook-form";
import { toast } from "sonner";

import { DeleteRecordDialog } from "@/components/admin/delete-record-dialog";
import { FormAlert, FormSection, TextField, useZodForm } from "@/components/admin/form";
import type { ContentLocale } from "@/components/admin/locale-tabs";
import {
  DateTimeField,
  LocalizedFields,
  RecordHeader,
  SelectField,
  SwitchField,
  type LocalizedFormField,
} from "@/components/admin/record-form";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { fieldOf } from "@/lib/admin/activity";
import {
  useCreateCampaignMutation,
  useDeleteCampaignMutation,
  useUpdateCampaignMutation,
} from "@/lib/admin/api/promotions";
import { firstLocaleWithError } from "@/lib/admin/fields";
import {
  campaignFormSchema,
  campaignPayload,
  campaignScopeLabels,
  campaignScopes,
  campaignValues,
  discountTypeLabels,
  discountTypes,
  type AdminCampaign,
  type CampaignFormValues,
} from "@/lib/admin/promotions";
import { showSaveError } from "@/lib/admin/save-errors";

import { TargetsField } from "./targets-field";

const listPath = "/admin/campaigns";

const textFields: LocalizedFormField<CampaignFormValues>[] = [{ name: "name", label: "Ad", required: true }];

export function CampaignForm({
  campaign,
  canManage,
  onRemoved,
}: {
  campaign: AdminCampaign | null;
  canManage: boolean;
  onRemoved: () => void;
}) {
  const router = useRouter();
  const [locale, setLocale] = useState<ContentLocale>("az");
  const [formError, setFormError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [createRecord] = useCreateCampaignMutation();
  const [updateRecord] = useUpdateCampaignMutation();
  const [deleteRecord] = useDeleteCampaignMutation();
  const form = useZodForm(campaignFormSchema, { defaultValues: campaignValues(campaign) });
  const { control } = form;
  const { isDirty, isSubmitting, errors } = form.formState;
  const [scope, targetIds, discountType] = useWatch({
    control,
    name: ["scope", "targetIds", "discountType"],
  });
  useUnsavedChanges(isDirty);

  const onSubmit = form.handleSubmit(
    async (values) => {
      setFormError(null);
      const body = campaignPayload(values);
      const isField = fieldOf(values);
      try {
        if (campaign) {
          form.reset(campaignValues(await updateRecord({ id: campaign.id, body }).unwrap()));
          toast.success("Dəyişikliklər yadda saxlanıldı.");
        } else {
          await createRecord(body).unwrap();
          form.reset(values);
          toast.success("Kampaniya yaradıldı.");
          router.push(listPath);
        }
      } catch (error) {
        setFormError(showSaveError(error, form.setError, (path) => path === "targetIds" || isField(path)));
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
      <RecordHeader
        title={campaign ? campaign.name.az : "Yeni kampaniya"}
        description={
          canManage
            ? "Kampaniyalar toplanmır: hər məhsula onun üçün ən sərfəli olan kampaniya tətbiq olunur."
            : "Kampaniyaları yalnız administrator dəyişə bilər."
        }
        formId="campaign-form"
        listPath={listPath}
        exists={campaign !== null}
        saving={isSubmitting}
        uploading={false}
        locked={!canManage}
        onDelete={() => setDeleting(true)}
      />
      <form id="campaign-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormAlert message={formError} />
        <div className="grid items-start gap-4 lg:grid-cols-3">
          <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
            <FormSection title="Ad">
              <LocalizedFields
                control={control}
                fields={textFields}
                errors={errors}
                locale={locale}
                onLocaleChange={setLocale}
                disabled={!canManage}
              />
            </FormSection>
            <FormSection title="Nəyə aiddir">
              <fieldset disabled={!canManage} className="flex min-w-0 flex-col gap-4">
                <SelectField
                  control={control}
                  name="scope"
                  label="Məhsullar"
                  hint={scope === "CATEGORY" ? "Kateqoriyanın alt kateqoriyaları da daxildir." : undefined}
                  options={campaignScopes}
                  labels={campaignScopeLabels}
                />
                {scope === "ALL" ? null : (
                  <TargetsField
                    key={scope}
                    scope={scope}
                    value={targetIds[scope]}
                    saved={campaign?.scope === scope ? campaign.targetIds : []}
                    canManage={canManage}
                    error={errors.targetIds?.message}
                    onChange={(ids) => {
                      form.setValue(`targetIds.${scope}`, ids, { shouldDirty: true });
                      form.clearErrors("targetIds");
                    }}
                  />
                )}
              </fieldset>
            </FormSection>
          </div>
          <fieldset disabled={!canManage} className="flex min-w-0 flex-col gap-4">
            <FormSection title="Endirim və vaxt">
              <SwitchField
                control={control}
                name="active"
                label="Kampaniya aktivdir"
                hint="Söndürülsə, vaxtı çatsa da endirim tətbiq olunmur."
              />
              <SelectField
                control={control}
                name="discountType"
                label="Endirim növü"
                options={discountTypes}
                labels={discountTypeLabels}
              />
              <TextField
                control={control}
                name="discountValue"
                label={discountType === "PERCENT" ? "Endirim (%)" : "Endirim (₼)"}
                hint={discountType === "AMOUNT" ? "Məbləğ hər məhsul ədədindən çıxılır." : undefined}
                required
                inputMode="decimal"
              />
              <p className="text-muted-foreground text-xs">Bütün vaxtlar Bakı vaxtı ilədir.</p>
              <DateTimeField control={control} name="startsAt" label="Başlayır" />
              <DateTimeField control={control} name="endsAt" label="Bitir" />
            </FormSection>
          </fieldset>
        </div>
      </form>
      {deleting && campaign ? (
        <DeleteRecordDialog
          title={campaign.name.az}
          onDelete={() => deleteRecord(campaign.id).unwrap()}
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
