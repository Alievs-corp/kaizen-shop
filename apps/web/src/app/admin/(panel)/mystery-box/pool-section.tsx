"use client";

import { Add, Trash } from "iconsax-reactjs";
import { useState } from "react";
import { useFieldArray, type UseFormReturn } from "react-hook-form";

import { FormSection, TextField } from "@/components/admin/form";
import { StockBadge } from "@/components/admin/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDebounced } from "@/hooks/use-debounced";
import { describeError } from "@/lib/admin/api/errors";
import { useGetProductsQuery, useLazyGetProductQuery } from "@/lib/admin/api/products";
import { maxPoolSize, poolEntries, type MysteryBoxFormValues, type PoolEntry } from "@/lib/admin/mystery-boxes";
import { textOf } from "@/lib/admin/text";
import { formatPrice } from "@/lib/money";

function ProductSearch({ taken, onAdd }: { taken: ReadonlySet<string>; onAdd: (entries: PoolEntry[]) => void }) {
  const [text, setText] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const query = useDebounced(text.trim(), 300);
  const { currentData, error, isFetching } = useGetProductsQuery(
    { q: query, category: "", status: "ACTIVE", sort: null, page: 0, size: 8 },
    { skip: !query },
  );
  const [loadProduct, loading] = useLazyGetProductQuery();

  async function add(id: string, name: string) {
    setMessage(null);
    try {
      const entries = poolEntries(await loadProduct(id).unwrap(), taken);
      if (entries.length === 0) setMessage(`«${name}» artıq hovuzdadır.`);
      else onAdd(entries);
    } catch (failure) {
      setMessage(describeError(failure));
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Input
        type="search"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setMessage(null);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
        placeholder="Hovuza əlavə etmək üçün məhsul axtar"
        aria-label="Məhsul axtar"
      />
      {query && currentData ? (
        <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
          {currentData.content.map((product) => {
            const name = textOf(product.name);
            return (
              <li key={product.id} className="flex items-center justify-between gap-3 px-3 py-1.5">
                <span className="min-w-0 truncate">{name}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={loading.isFetching}
                  aria-label={`Hovuza əlavə et: ${name}`}
                  onClick={() => add(product.id, name)}
                >
                  <Add />
                  Əlavə et
                </Button>
              </li>
            );
          })}
          {currentData.content.length === 0 ? (
            <li className="px-3 py-2 text-muted-foreground">Satışda belə məhsul tapılmadı.</li>
          ) : null}
        </ul>
      ) : null}
      <p role="status" className="text-xs font-bold empty:hidden">
        {message ?? (error ? describeError(error) : isFetching ? "Axtarılır" : null)}
      </p>
    </div>
  );
}

export function PoolSection({ form }: { form: UseFormReturn<MysteryBoxFormValues, unknown, MysteryBoxFormValues> }) {
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "pool" });
  const error = form.formState.errors.pool;
  const problem = error?.root?.message ?? error?.message;

  return (
    <FormSection title="Qutunun hovuzu">
      <p className="text-xs text-muted-foreground">
        Qutu satılanda server buradan stokda olan fərqli məhsulları seçir. Çəki böyük olduqca məhsulun düşmə ehtimalı
        artır: çəkisi 10 olan 1 olandan on dəfə çox düşür. Alıcı hansı məhsulların düşə biləcəyini görür, çəkiləri
        görmür.
      </p>
      {fields.length < maxPoolSize ? (
        <ProductSearch
          taken={new Set(fields.map((item) => item.variantId))}
          onAdd={(entries) => {
            append(entries.slice(0, maxPoolSize - fields.length), { shouldFocus: false });
            form.clearErrors("pool");
          }}
        />
      ) : null}
      {problem ? (
        <p role="alert" className="text-xs font-bold text-destructive">
          {problem}
        </p>
      ) : null}
      {fields.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {fields.map((item, index) => (
            <li key={item.id} className="flex flex-wrap items-end gap-3 rounded-md border border-border p-3">
              <div className="flex min-w-48 flex-1 flex-col gap-1">
                <span className="font-bold break-words">{item.label}</span>
                <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {formatPrice(item.price)}, stok: {item.stock}
                  {item.onSale ? <StockBadge stock={item.stock} /> : <Badge>Satışda deyil</Badge>}
                </span>
              </div>
              <TextField
                control={form.control}
                name={`pool.${index}.weight`}
                label="Çəki"
                inputMode="numeric"
                className="w-24"
              />
              <Button
                variant="ghost"
                size="icon"
                className="text-destructive"
                aria-label={`Hovuzdan sil: ${item.label}`}
                onClick={() => remove(index)}
              >
                <Trash />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">Hovuz boşdur.</p>
      )}
    </FormSection>
  );
}
