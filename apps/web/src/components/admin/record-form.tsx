"use client";

import { Trash, type Icon } from "iconsax-reactjs";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { Control, FieldPath, FieldValues } from "react-hook-form";

import { AccentPicker } from "@/components/admin/accent";
import { FormField, FormSection, TextField } from "@/components/admin/form";
import { FormSkeleton } from "@/components/admin/form-skeleton";
import { ImagesInput } from "@/components/admin/images-input";
import { contentLocaleLabels, contentLocales, LocaleTabs, type ContentLocale } from "@/components/admin/locale-tabs";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { describeError } from "@/lib/admin/api/errors";
import type { Accent } from "@/lib/api/types";

type FormControl<Values extends FieldValues> = Control<Values, unknown, FieldValues>;

export function RecordEditor<Row extends { id: string }>({
  id,
  query,
  icon,
  missing,
  listPath,
  children,
}: {
  id?: string;
  query: { data?: Row[]; error?: unknown; isFetching: boolean; refetch: () => unknown };
  icon: Icon;
  missing: string;
  listPath: string;
  children: (record: Row | null, onRemoved: () => void) => ReactNode;
}) {
  const [removed, setRemoved] = useState(false);
  const { data, error, isFetching, refetch } = query;
  const record = id ? data?.find((item) => item.id === id) : undefined;

  if (!data && error) return <ErrorState message={describeError(error)} onRetry={() => refetch()} />;
  if (!data || removed || (id && !record && isFetching)) return <FormSkeleton />;
  if (id && !record) {
    return (
      <EmptyState
        icon={icon}
        title={missing}
        action={
          <Button asChild variant="outline">
            <Link href={listPath}>Siyahıya qayıt</Link>
          </Button>
        }
      />
    );
  }
  return children(record ?? null, () => setRemoved(true));
}

export function RecordHeader({
  title,
  description,
  formId,
  listPath,
  exists,
  saving,
  uploading,
  locked = false,
  onDelete,
}: {
  title: string;
  description: ReactNode;
  formId: string;
  listPath: string;
  exists: boolean;
  saving: boolean;
  uploading: boolean;
  locked?: boolean;
  onDelete: () => void;
}) {
  return (
    <PageHeader
      title={title}
      description={description}
      actions={
        <>
          {exists && !locked ? (
            <Button variant="outline" className="text-destructive" onClick={onDelete}>
              <Trash />
              Sil
            </Button>
          ) : null}
          <Button asChild variant="outline">
            <Link href={listPath}>Siyahıya qayıt</Link>
          </Button>
          {locked ? null : (
            <Button type="submit" form={formId} disabled={saving || uploading}>
              {saving ? "Saxlanılır" : uploading ? "Şəkil yüklənir" : exists ? "Yadda saxla" : "Yarat"}
            </Button>
          )}
        </>
      }
    />
  );
}

export type LocalizedFormField<Values extends FieldValues> = {
  name: keyof Values & string;
  label: string;
  required?: boolean;
  rows?: number;
};

export function LocalizedFields<Values extends FieldValues>({
  control,
  fields,
  errors,
  locale,
  onLocaleChange,
  disabled = false,
}: {
  control: FormControl<Values>;
  fields: readonly LocalizedFormField<Values>[];
  errors: object;
  locale: ContentLocale;
  onLocaleChange: (locale: ContentLocale) => void;
  disabled?: boolean;
}) {
  const failed = errors as Record<string, Partial<Record<ContentLocale, unknown>> | undefined>;
  const invalid = Object.fromEntries(
    contentLocales.map((item) => [item, fields.some((field) => Boolean(failed[field.name]?.[item]))]),
  );
  return (
    <LocaleTabs value={locale} onValueChange={onLocaleChange} invalid={invalid}>
      {(item) => (
        <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-4">
          {item === "az" ? null : (
            <p className="text-xs text-muted-foreground">
              Boş qalan sahənin yerinə saytda Azərbaycan dilindəki mətn göstəriləcək.
            </p>
          )}
          {fields.map(({ name, label, required, rows }) => {
            const path = `${name}.${item}` as FieldPath<Values>;
            const text = `${label} (${contentLocaleLabels[item]})`;
            const mandatory = required && item === "az";
            if (!rows) {
              return <TextField key={name} control={control} name={path} label={text} required={mandatory} lang={item} />;
            }
            return (
              <FormField
                key={name}
                control={control}
                name={path}
                label={text}
                required={mandatory}
                render={({ field, id, invalid: wrong, describedBy }) => (
                  <Textarea {...field} id={id} rows={rows} lang={item} aria-invalid={wrong} aria-describedby={describedBy} />
                )}
              />
            );
          })}
        </fieldset>
      )}
    </LocaleTabs>
  );
}

export function SlugInput<Values extends FieldValues>({ control }: { control: FormControl<Values> }) {
  return (
    <TextField
      control={control}
      name={"slug" as FieldPath<Values>}
      label="Slug"
      hint="Saytdakı ünvanın hissəsidir. Boş buraxsanız, Azərbaycan dilindəki başlıqdan avtomatik yaradılacaq."
      autoCapitalize="none"
      spellCheck={false}
    />
  );
}

export function DateTimeField<Values extends FieldValues>({
  control,
  name,
  label,
  hint,
}: {
  control: FormControl<Values>;
  name: FieldPath<Values>;
  label: string;
  hint?: string;
}) {
  return (
    <TextField control={control} name={name} label={label} hint={hint} required type="datetime-local" max="2099-12-31T23:59" />
  );
}

export function SelectField<Values extends FieldValues, Option extends string>({
  control,
  name,
  label,
  hint,
  options,
  labels,
}: {
  control: FormControl<Values>;
  name: FieldPath<Values>;
  label: string;
  hint?: string;
  options: readonly Option[];
  labels: Record<Option, string>;
}) {
  return (
    <FormField
      control={control}
      name={name}
      label={label}
      hint={hint}
      render={({ field, id, invalid, describedBy }) => (
        <Select value={field.value as string} onValueChange={field.onChange}>
          <SelectTrigger id={id} className="w-full" onBlur={field.onBlur} aria-invalid={invalid} aria-describedby={describedBy}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option} value={option}>
                {labels[option]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    />
  );
}

export function SwitchField<Values extends FieldValues>({
  control,
  name,
  label,
  hint,
}: {
  control: FormControl<Values>;
  name: FieldPath<Values>;
  label: string;
  hint: string;
}) {
  return (
    <FormField
      control={control}
      name={name}
      label={label}
      hint={hint}
      render={({ field, id, describedBy }) => (
        <Switch id={id} checked={Boolean(field.value)} onCheckedChange={field.onChange} aria-describedby={describedBy} />
      )}
    />
  );
}

export function LookSection<Values extends FieldValues>({
  control,
  activeHint,
  onUploading,
  children,
}: {
  control: FormControl<Values>;
  activeHint: string;
  onUploading: (busy: boolean) => void;
  children?: ReactNode;
}) {
  return (
    <FormSection title="Görünüş">
      <SwitchField control={control} name={"active" as FieldPath<Values>} label="Saytda göstər" hint={activeHint} />
      {children}
      <FormField
        control={control}
        name={"accent" as FieldPath<Values>}
        label="Vurğu rəngi"
        render={({ field, id, describedBy }) => (
          <AccentPicker id={id} value={field.value as Accent} onChange={field.onChange} describedBy={describedBy} />
        )}
      />
      <FormField
        control={control}
        name={"imageUrl" as FieldPath<Values>}
        label="Şəkil"
        hint="JPEG, PNG və ya WebP, ən çox 8 MB. Boş qala bilər."
        render={({ field, id, describedBy }) => (
          <ImagesInput
            id={id}
            value={field.value ? [String(field.value)] : []}
            max={1}
            onAdd={field.onChange}
            onChange={(images) => field.onChange(images[0] ?? "")}
            onBusyChange={onUploading}
            describedBy={describedBy}
          />
        )}
      />
    </FormSection>
  );
}
