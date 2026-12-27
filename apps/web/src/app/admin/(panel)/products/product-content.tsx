"use client";

import type { ReactNode } from "react";
import type { UseFormReturn } from "react-hook-form";

import { FormField, FormSection, TextField } from "@/components/admin/form";
import { ImagesInput } from "@/components/admin/images-input";
import { contentLocaleLabels, LocaleTabs, type ContentLocale } from "@/components/admin/locale-tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { maxImages, type ProductFormValues } from "@/lib/admin/product-form";

import { AttributesSection } from "./attributes-section";
import { VariantsSection } from "./variants-section";

type ProductFormReturn = UseFormReturn<ProductFormValues, unknown, ProductFormValues>;

const nothing = "__none";

export function ProductSelect({
  form,
  name,
  label,
  options,
  emptyLabel,
  hint,
  required,
}: {
  form: ProductFormReturn;
  name: "categoryId" | "franchiseId" | "sellerId";
  label: string;
  options: readonly { value: string; label: string }[];
  emptyLabel?: string;
  hint?: string;
  required?: boolean;
}) {
  return (
    <FormField
      control={form.control}
      name={name}
      label={label}
      hint={hint}
      required={required}
      render={({ field, id, invalid, describedBy }) => (
        <Select
          value={emptyLabel ? field.value || nothing : field.value}
          onValueChange={(value) => field.onChange(value === nothing ? "" : value)}
        >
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
            {emptyLabel ? <SelectItem value={nothing}>{emptyLabel}</SelectItem> : null}
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    />
  );
}

export function ProductContent({
  form,
  locale,
  onLocaleChange,
  onUploading,
  children,
}: {
  form: ProductFormReturn;
  locale: ContentLocale;
  onLocaleChange: (locale: ContentLocale) => void;
  onUploading: (busy: boolean) => void;
  children?: ReactNode;
}) {
  const { errors } = form.formState;
  return (
    <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
      <FormSection title="Əsas məlumat">
        <LocaleTabs
          value={locale}
          onValueChange={onLocaleChange}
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
        {children}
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
              onBusyChange={onUploading}
              describedBy={describedBy}
            />
          )}
        />
      </FormSection>
      <VariantsSection form={form} locale={locale} onLocaleChange={onLocaleChange} />
      <AttributesSection form={form} locale={locale} onLocaleChange={onLocaleChange} />
    </div>
  );
}
