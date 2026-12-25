"use client";

import { Add, Trash } from "iconsax-reactjs";
import { useFieldArray, type UseFormReturn } from "react-hook-form";

import { FormField, FormSection, TextField } from "@/components/admin/form";
import { LocaleTabs, type ContentLocale } from "@/components/admin/locale-tabs";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { emptyVariant, maxVariants, type ProductFormValues } from "@/lib/admin/product-form";

export function VariantsSection({
  form,
  locale,
  onLocaleChange,
}: {
  form: UseFormReturn<ProductFormValues, unknown, ProductFormValues>;
  locale: ContentLocale;
  onLocaleChange: (locale: ContentLocale) => void;
}) {
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "variants" });
  const single = fields.length === 1;

  return (
    <FormSection title="Variantlar, qiymət və stok">
      <p className="text-xs text-muted-foreground">
        Ölçüsü və ya rəngi olmayan məhsulun bir variantı olur, adı boş qala bilər. SKU boş qalsa, avtomatik yaradılır.
      </p>
      <LocaleTabs value={locale} onValueChange={onLocaleChange}>
        {(item) => (
          <ul className="flex flex-col gap-3">
            {fields.map((variant, index) => (
              <li key={variant.id} className="rounded-md border border-border p-3">
                <div className="grid gap-3 sm:grid-cols-6">
                  <TextField
                    control={form.control}
                    name={`variants.${index}.name.${item}`}
                    label={`Ad (${item.toUpperCase()})`}
                    required={!single && item === "az"}
                    placeholder={single ? "" : "Məsələn: M"}
                    className="sm:col-span-3"
                    lang={item}
                  />
                  <TextField
                    control={form.control}
                    name={`variants.${index}.sku`}
                    label="SKU"
                    className="sm:col-span-3"
                    autoCapitalize="none"
                    spellCheck={false}
                  />
                  <TextField
                    control={form.control}
                    name={`variants.${index}.price`}
                    label="Qiymət (₼)"
                    required
                    inputMode="decimal"
                    className="sm:col-span-2"
                  />
                  <TextField
                    control={form.control}
                    name={`variants.${index}.compareAtPrice`}
                    label="Köhnə qiymət (₼)"
                    inputMode="decimal"
                    className="sm:col-span-2"
                  />
                  <TextField
                    control={form.control}
                    name={`variants.${index}.stock`}
                    label="Stok"
                    required
                    inputMode="numeric"
                    className="sm:col-span-2"
                  />
                </div>
                <div className="mt-3 flex items-end justify-between gap-3">
                  <FormField
                    control={form.control}
                    name={`variants.${index}.active`}
                    label="Satışdadır"
                    render={({ field, id }) => (
                      <Switch id={id} checked={field.value} onCheckedChange={field.onChange} />
                    )}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive"
                    disabled={single}
                    aria-label={`Variant ${index + 1}: sil`}
                    onClick={() => remove(index)}
                  >
                    <Trash />
                    Sil
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </LocaleTabs>
      <Button
        variant="outline"
        className="w-fit"
        disabled={fields.length >= maxVariants}
        onClick={() => append({ ...emptyVariant, price: form.getValues("variants").at(-1)?.price ?? "" })}
      >
        <Add />
        Variant əlavə et
      </Button>
    </FormSection>
  );
}
