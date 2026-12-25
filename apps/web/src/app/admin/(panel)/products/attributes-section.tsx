"use client";

import { Add, Trash } from "iconsax-reactjs";
import { useFieldArray, type UseFormReturn } from "react-hook-form";

import { FormSection, TextField } from "@/components/admin/form";
import { LocaleTabs, type ContentLocale } from "@/components/admin/locale-tabs";
import { Button } from "@/components/ui/button";
import { emptyAttribute, maxAttributes, type ProductFormValues } from "@/lib/admin/product-form";

export function AttributesSection({
  form,
  locale,
  onLocaleChange,
}: {
  form: UseFormReturn<ProductFormValues, unknown, ProductFormValues>;
  locale: ContentLocale;
  onLocaleChange: (locale: ContentLocale) => void;
}) {
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "attributes" });

  return (
    <FormSection title="Xüsusiyyətlər">
      {fields.length === 0 ? (
        <p className="text-muted-foreground">Material, hündürlük və ya istehsalçı kimi məlumatları əlavə edin.</p>
      ) : (
        <LocaleTabs value={locale} onValueChange={onLocaleChange}>
          {(item) => (
            <ul className="flex flex-col gap-3">
              {fields.map((attribute, index) => (
                <li key={attribute.id} className="flex items-start gap-3">
                  <TextField
                    control={form.control}
                    name={`attributes.${index}.name.${item}`}
                    label={`Ad (${item.toUpperCase()})`}
                    required={item === "az"}
                    className="flex-1"
                    lang={item}
                  />
                  <TextField
                    control={form.control}
                    name={`attributes.${index}.value.${item}`}
                    label={`Dəyər (${item.toUpperCase()})`}
                    required={item === "az"}
                    className="flex-1"
                    lang={item}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="mt-5 text-destructive"
                    aria-label={`Xüsusiyyət ${index + 1}: sil`}
                    onClick={() => remove(index)}
                  >
                    <Trash />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </LocaleTabs>
      )}
      <Button
        variant="outline"
        className="w-fit"
        disabled={fields.length >= maxAttributes}
        onClick={() => append(emptyAttribute)}
      >
        <Add />
        Xüsusiyyət əlavə et
      </Button>
    </FormSection>
  );
}
