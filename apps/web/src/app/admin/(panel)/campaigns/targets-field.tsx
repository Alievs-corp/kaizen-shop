"use client";

import { Add, Trash } from "iconsax-reactjs";
import { useId, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDebounced } from "@/hooks/use-debounced";
import { useGetCategoriesQuery } from "@/lib/admin/api/categories";
import { describeError } from "@/lib/admin/api/errors";
import { useGetFranchisesQuery } from "@/lib/admin/api/franchises";
import { useGetProductsQuery } from "@/lib/admin/api/products";
import { useGetTargetNamesQuery } from "@/lib/admin/api/promotions";
import { categoryOptions } from "@/lib/admin/categories";
import { maxTargets, missingTargets, type TargetScope } from "@/lib/admin/promotions";
import { fold, textOf } from "@/lib/admin/text";

type Option = { value: string; label: string };

const unnamed = "Saytda görünməyən seçim";

const deleted = "Silinmiş seçim";

const chosenListClass =
  "divide-border border-border flex max-h-72 flex-col divide-y overflow-y-auto rounded-md border";

function Status({ error, busy }: { error: unknown; busy: boolean }) {
  return (
    <p role="status" className="text-xs font-bold empty:hidden">
      {error ? describeError(error) : busy ? "Yüklənir" : null}
    </p>
  );
}

function ChosenRow({ name, onRemove }: { name: string; onRemove?: () => void }) {
  return (
    <li className="flex min-h-10 items-center justify-between gap-3 px-3 py-1">
      <span className="min-w-0 break-words">{name}</span>
      {onRemove ? (
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-destructive"
          aria-label={`Seçimdən sil: ${name}`}
          onClick={onRemove}
        >
          <Trash />
        </Button>
      ) : null}
    </li>
  );
}

function OptionList({
  options,
  value,
  onChange,
}: {
  options: readonly Option[];
  value: readonly string[];
  onChange: (ids: string[]) => void;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const shown = options.filter((option) => fold(option.label).includes(fold(text)));
  const missing = missingTargets(value, options);

  return (
    <div className="flex flex-col gap-2">
      {missing.length > 0 ? (
        <>
          <p className="font-bold">Bunlar artıq mövcud deyil. Kampaniyanı saxlamaq üçün onları silin.</p>
          <ul className={chosenListClass}>
            {missing.map((target) => (
              <ChosenRow
                key={target}
                name={deleted}
                onRemove={() => onChange(value.filter((item) => item !== target))}
              />
            ))}
          </ul>
        </>
      ) : null}
      <Input
        type="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
        placeholder="Siyahıda axtar"
        aria-label="Siyahıda axtar"
      />
      <ul className="border-border flex max-h-72 flex-col gap-1 overflow-y-auto rounded-md border p-3">
        {shown.map((option) => (
          <li key={option.value} className="flex min-h-8 items-center gap-3">
            <Checkbox
              id={`${id}-${option.value}`}
              checked={value.includes(option.value)}
              onCheckedChange={(checked) =>
                onChange(
                  checked === true ? [...value, option.value] : value.filter((item) => item !== option.value),
                )
              }
            />
            <Label htmlFor={`${id}-${option.value}`} className="min-w-0 cursor-pointer break-words">
              {option.label}
            </Label>
          </li>
        ))}
        {shown.length === 0 ? <li className="text-muted-foreground">Uyğun seçim yoxdur.</li> : null}
      </ul>
    </div>
  );
}

function CategoryTargets({
  value,
  onChange,
}: {
  value: readonly string[];
  onChange: (ids: string[]) => void;
}) {
  const { data, error, isLoading } = useGetCategoriesQuery();
  const options = useMemo(() => (data ? categoryOptions(data, (category) => category.id) : []), [data]);
  if (!data) return <Status error={error} busy={isLoading} />;
  return <OptionList options={options} value={value} onChange={onChange} />;
}

function FranchiseTargets({
  value,
  onChange,
}: {
  value: readonly string[];
  onChange: (ids: string[]) => void;
}) {
  const { data, error, isLoading } = useGetFranchisesQuery();
  if (!data) return <Status error={error} busy={isLoading} />;
  return (
    <OptionList
      options={data.map((franchise) => ({ value: franchise.id, label: franchise.name.az }))}
      value={value}
      onChange={onChange}
    />
  );
}

function ChosenList({
  scope,
  value,
  saved,
  known,
  onRemove,
}: {
  scope: TargetScope;
  value: readonly string[];
  saved: string[];
  known: Readonly<Record<string, string>>;
  onRemove?: (id: string) => void;
}) {
  const { data, error, isLoading } = useGetTargetNamesQuery(
    { scope, ids: saved },
    { skip: saved.length === 0 },
  );
  if (value.length === 0) return <p className="text-muted-foreground">Hələ heç nə seçilməyib.</p>;
  return (
    <>
      <Status error={error} busy={isLoading} />
      <ul className={chosenListClass}>
        {value.map((id) => {
          const name = known[id] ?? data?.[id] ?? (isLoading ? "Yüklənir" : unnamed);
          return <ChosenRow key={id} name={name} onRemove={onRemove ? () => onRemove(id) : undefined} />;
        })}
      </ul>
    </>
  );
}

function ProductTargets({
  value,
  saved,
  onChange,
}: {
  value: readonly string[];
  saved: string[];
  onChange: (ids: string[]) => void;
}) {
  const [text, setText] = useState("");
  const [known, setKnown] = useState<Record<string, string>>({});
  const query = useDebounced(text.trim(), 300);
  const { currentData, error, isFetching } = useGetProductsQuery(
    { q: query, category: "", status: "", sort: null, page: 0, size: 8 },
    { skip: !query },
  );
  const full = value.length >= maxTargets;

  return (
    <div className="flex flex-col gap-3">
      <Input
        type="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
        placeholder="Əlavə etmək üçün məhsul axtar"
        aria-label="Məhsul axtar"
      />
      {query && currentData ? (
        <ul className="divide-border border-border flex flex-col divide-y rounded-md border">
          {currentData.content.map((product) => {
            const name = textOf(product.name);
            const chosen = value.includes(product.id);
            return (
              <li key={product.id} className="flex items-center justify-between gap-3 px-3 py-1.5">
                <span className="min-w-0 truncate">{name}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={chosen || full}
                  aria-label={`Əlavə et: ${name}`}
                  onClick={() => {
                    setKnown((previous) => ({ ...previous, [product.id]: name }));
                    onChange([...value, product.id]);
                  }}
                >
                  <Add />
                  {chosen ? "Seçilib" : "Əlavə et"}
                </Button>
              </li>
            );
          })}
          {currentData.content.length === 0 ? (
            <li className="text-muted-foreground px-3 py-2">Belə məhsul tapılmadı.</li>
          ) : null}
        </ul>
      ) : null}
      <Status error={error} busy={isFetching} />
      <ChosenList
        scope="PRODUCT"
        value={value}
        saved={saved}
        known={known}
        onRemove={(id) => onChange(value.filter((item) => item !== id))}
      />
    </div>
  );
}

export function TargetsField({
  scope,
  value,
  saved,
  canManage,
  error,
  onChange,
}: {
  scope: TargetScope;
  value: readonly string[];
  saved: string[];
  canManage: boolean;
  error: string | undefined;
  onChange: (ids: string[]) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-muted-foreground text-xs tabular-nums">
        Seçilib: {value.length} / {maxTargets}
      </p>
      {!canManage ? (
        <ChosenList scope={scope} value={value} saved={saved} known={{}} />
      ) : scope === "CATEGORY" ? (
        <CategoryTargets value={value} onChange={onChange} />
      ) : scope === "FRANCHISE" ? (
        <FranchiseTargets value={value} onChange={onChange} />
      ) : (
        <ProductTargets value={value} saved={saved} onChange={onChange} />
      )}
      {error ? (
        <p role="alert" className="text-destructive text-xs font-bold">
          {error}
        </p>
      ) : null}
    </div>
  );
}
