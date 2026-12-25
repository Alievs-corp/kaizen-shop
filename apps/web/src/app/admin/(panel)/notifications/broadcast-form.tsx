"use client";

import { Send2, Trash } from "iconsax-reactjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useWatch } from "react-hook-form";
import { toast } from "sonner";

import { FormAlert, FormField, FormSection, TextField, useZodForm } from "@/components/admin/form";
import { contentLocaleLabels, LocaleTabs, type ContentLocale } from "@/components/admin/locale-tabs";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import {
  useCreateBroadcastMutation,
  useGetAudienceQuery,
  useUpdateBroadcastMutation,
} from "@/lib/admin/api/broadcasts";
import { describeError } from "@/lib/admin/api/errors";
import {
  broadcastFormSchema,
  broadcastValues,
  channelOptions,
  isBroadcastField,
  smsLimit,
  smsParts,
  type AdminBroadcast,
} from "@/lib/admin/broadcasts";
import { firstLocaleWithError } from "@/lib/admin/fields";
import { formatCount } from "@/lib/admin/format";
import { showSaveError } from "@/lib/admin/save-errors";

import { DeleteBroadcastDialog } from "./delete-broadcast-dialog";
import { SendBroadcastDialog } from "./send-broadcast-dialog";

const listPath = "/admin/notifications";

function textHint(locale: ContentLocale, sms: boolean, text: string): string | undefined {
  const parts = [
    locale === "az" ? "" : "Boş qalsa, Azərbaycan dilindəki mətn gedəcək.",
    sms
      ? `${text.length} / ${smsLimit} simvol, ${smsParts(text)} SMS. Azərbaycan və kiril hərfləri ilə bir SMS 70 simvoldur.`
      : "",
  ];
  return parts.filter(Boolean).join(" ") || undefined;
}

export function BroadcastForm({
  broadcast,
  onRemoved,
}: {
  broadcast: AdminBroadcast | null;
  onRemoved?: () => void;
}) {
  const router = useRouter();
  const [locale, setLocale] = useState<ContentLocale>("az");
  const [formError, setFormError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<"send" | "delete" | null>(null);
  const [createBroadcast] = useCreateBroadcastMutation();
  const [updateBroadcast] = useUpdateBroadcastMutation();
  const audience = useGetAudienceQuery(undefined, { refetchOnMountOrArgChange: true });
  const form = useZodForm(broadcastFormSchema, { defaultValues: broadcastValues(broadcast) });
  const { isDirty, isSubmitting, errors } = form.formState;
  const [channel, text] = useWatch({ control: form.control, name: ["channel", "text"] });
  useUnsavedChanges(isDirty);

  const sms = channel === "SMS";
  const recipients = audience.data ? (sms ? audience.data.sms : audience.data.inApp) : null;
  const smsBlocked = sms && audience.data?.smsAvailable === false;

  const onSubmit = form.handleSubmit(
    async (body) => {
      setFormError(null);
      try {
        if (broadcast) {
          form.reset(broadcastValues(await updateBroadcast({ id: broadcast.id, body }).unwrap()));
          toast.success("Qaralama yadda saxlanıldı.");
        } else {
          const created = await createBroadcast(body).unwrap();
          form.reset(body);
          toast.success("Qaralama yaradıldı.");
          router.replace(`${listPath}/${created.id}`);
        }
      } catch (error) {
        setFormError(showSaveError(error, form.setError, isBroadcastField));
      }
    },
    (invalid) => {
      const failedLocale = firstLocaleWithError(invalid.title) ?? firstLocaleWithError(invalid.text);
      if (failedLocale) setLocale(failedLocale);
      setFormError("Formada səhvlər var. İşarələnmiş sahələri düzəldin.");
    },
  );

  return (
    <>
      <PageHeader
        title={broadcast ? "Qaralama" : "Yeni bildiriş"}
        description="Bildirişi yalnız ona razılıq vermiş müştərilər alır."
        actions={
          <>
            {broadcast ? (
              <Button variant="outline" className="text-destructive" onClick={() => setDialog("delete")}>
                <Trash />
                Sil
              </Button>
            ) : null}
            <Button asChild variant="outline">
              <Link href={listPath}>Siyahıya qayıt</Link>
            </Button>
            <Button
              type="submit"
              form="broadcast-form"
              variant={broadcast ? "outline" : "default"}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Saxlanılır" : "Qaralama kimi saxla"}
            </Button>
            {broadcast ? (
              <Button
                onClick={() => setDialog("send")}
                disabled={isDirty || isSubmitting || !recipients || smsBlocked}
              >
                <Send2 />
                Göndər
              </Button>
            ) : null}
          </>
        }
      />
      <form id="broadcast-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormAlert message={formError} />
        <div className="grid items-start gap-4 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
            <FormSection title="Mətn">
              <LocaleTabs
                value={locale}
                onValueChange={setLocale}
                invalid={{
                  az: Boolean(errors.title?.az ?? errors.text?.az),
                  ru: Boolean(errors.title?.ru ?? errors.text?.ru),
                  en: Boolean(errors.title?.en ?? errors.text?.en),
                }}
              >
                {(item) => (
                  <div className="flex flex-col gap-4">
                    {sms ? null : (
                      <TextField
                        control={form.control}
                        name={`title.${item}`}
                        label={`Başlıq (${contentLocaleLabels[item]})`}
                        required={item === "az"}
                        lang={item}
                      />
                    )}
                    <FormField
                      control={form.control}
                      name={`text.${item}`}
                      label={`Mətn (${contentLocaleLabels[item]})`}
                      required={item === "az"}
                      hint={textHint(item, sms, text[item])}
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
            </FormSection>
          </div>
          <FormSection title="Kimə gedir">
            <FormField
              control={form.control}
              name="channel"
              label="Kanal"
              render={({ field, id, describedBy }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id={id} aria-describedby={describedBy} className="w-full" onBlur={field.onBlur}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {channelOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {audience.error ? (
              <FormAlert message={describeError(audience.error)} />
            ) : (
              <p aria-live="polite">
                Razılıq vermiş müştəri:{" "}
                <span className="font-bold tabular-nums">
                  {recipients === null ? "hesablanır" : formatCount(recipients)}
                </span>
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Razılıq hər mesajdan əvvəl yenidən yoxlanılır. Göndərişə qədər imtina edən müştəri mesajı almır.
            </p>
            {smsBlocked ? (
              <FormAlert message="SMS xidməti hələ qoşulmayıb. Qaralamanı saxlaya bilərsiniz, göndərmək mümkün deyil." />
            ) : null}
            {broadcast && isDirty ? (
              <p className="text-xs font-bold">Göndərməzdən əvvəl dəyişiklikləri yadda saxlayın.</p>
            ) : null}
          </FormSection>
        </div>
      </form>
      {dialog === "send" && broadcast && recipients ? (
        <SendBroadcastDialog broadcast={broadcast} recipients={recipients} onClose={() => setDialog(null)} />
      ) : null}
      {dialog === "delete" && broadcast ? (
        <DeleteBroadcastDialog
          broadcast={broadcast}
          onClose={() => setDialog(null)}
          onDeleted={() => {
            onRemoved?.();
            router.replace(listPath);
          }}
        />
      ) : null}
    </>
  );
}
