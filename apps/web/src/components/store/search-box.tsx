"use client";

import { SearchNormal1 } from "iconsax-reactjs";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useState, type FormEvent, type KeyboardEvent } from "react";

import { useEyecatch } from "@/components/motion/eyecatch";
import { StoreImage } from "@/components/store/store-image";
import { useDebounced } from "@/hooks/use-debounced";
import { useRouter } from "@/i18n/navigation";
import type { ApiEnvelope, SearchSuggestions } from "@/lib/api/types";
import { catalogHref, hiddenFields, type CatalogFilters } from "@/lib/catalog-filters";
import { formatPrice } from "@/lib/money";
import { suggestionOptions, type SuggestionOption } from "@/lib/suggestions";
import { cn } from "@/lib/utils";

const minimumLength = 2;
const typingPause = 200;

async function fetchSuggestions(text: string, locale: string, signal: AbortSignal) {
  const response = await fetch(`/api/backend/search/suggestions?q=${encodeURIComponent(text)}`, {
    headers: { "Accept-Language": locale },
    signal,
  });
  const envelope = (await response.json()) as ApiEnvelope<SearchSuggestions>;
  if (!response.ok || !envelope.success) throw new Error(envelope.message);
  return suggestionOptions(envelope.data);
}

export function SearchBox({ filters, autoFocus }: { filters: CatalogFilters; autoFocus: boolean }) {
  const t = useTranslations("catalog");
  const locale = useLocale();
  const router = useRouter();
  const navigate = useEyecatch();
  const id = useId();
  const [text, setText] = useState(filters.q);
  const [options, setOptions] = useState<SuggestionOption[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const wanted = useDebounced(text.trim(), typingPause);
  const enough = text.trim().length >= minimumLength;
  const expanded = open && enough && options.length > 0;

  useEffect(() => {
    if (!open || wanted.length < minimumLength) return;
    const controller = new AbortController();
    fetchSuggestions(wanted, locale, controller.signal)
      .then((next) => {
        setOptions(next);
        setActive(-1);
      })
      .catch(() => {
        if (!controller.signal.aborted) setOptions([]);
      });
    return () => controller.abort();
  }, [open, wanted, locale]);

  function submit(event: FormEvent) {
    event.preventDefault();
    setOpen(false);
    router.push(catalogHref(filters, { q: text.trim() }), { scroll: false });
  }

  function choose(option: SuggestionOption) {
    setOpen(false);
    if (option.kind === "product" && navigate) navigate(option.href, option.name);
    else router.push(option.href, { scroll: false });
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape" && expanded) {
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key === "Enter" && expanded) {
      const option = options[active];
      if (!option) return;
      event.preventDefault();
      choose(option);
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    if (!expanded) {
      setOpen(true);
      return;
    }
    const places = options.length + 1;
    const step = event.key === "ArrowDown" ? 1 : -1;
    setActive((value) => ((value + 1 + step + places) % places) - 1);
  }

  return (
    <form action="" onSubmit={submit} className="mt-6 flex max-w-xl gap-3" role="search">
      {hiddenFields(filters, ["q"]).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <label className="sr-only" htmlFor={`${id}-input`}>
        {t("searchPlaceholder")}
      </label>
      <div className="relative min-w-0 flex-1">
        <input
          id={`${id}-input`}
          name="q"
          type="search"
          value={text}
          maxLength={80}
          placeholder={t("searchPlaceholder")}
          autoFocus={autoFocus}
          autoComplete="off"
          role="combobox"
          aria-expanded={expanded}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={expanded && active >= 0 ? `${id}-${active}` : undefined}
          onChange={(event) => {
            setText(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className="field text-ink"
        />
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label={t("suggestions")}
          hidden={!expanded}
          className="absolute inset-x-0 top-full z-20 mt-2 max-h-[60vh] overflow-y-auto rounded-cel border-2 border-ink bg-paper p-1.5 text-ink shadow-cel"
        >
          {options.map((option, index) => (
            <li
              key={option.href}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === active}
              onPointerDown={(event) => event.preventDefault()}
              onPointerMove={() => setActive(index)}
              onClick={() => choose(option)}
              className={cn(
                "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 py-1.5",
                index === active && "bg-sun",
              )}
            >
              {option.kind === "product" && (
                <span className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-mist">
                  {option.imageUrl && (
                    <StoreImage src={option.imageUrl} alt="" fill sizes="2.5rem" className="object-contain p-0.5" />
                  )}
                </span>
              )}
              <span className="min-w-0 flex-1 truncate font-bold">{option.name}</span>
              <span className="shrink-0 text-sm font-extrabold">
                {option.kind === "product" ? formatPrice(option.price) : t(option.kind)}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <button type="submit" className="btn btn-sun shrink-0 px-5" aria-label={t("searchButton")}>
        <SearchNormal1 size={20} />
        <span className="max-sm:hidden">{t("searchButton")}</span>
      </button>
    </form>
  );
}
