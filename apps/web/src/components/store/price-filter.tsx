"use client";

import { CloseCircle } from "iconsax-reactjs";
import { useTranslations } from "next-intl";
import type { FormEvent } from "react";

import { Link, useRouter } from "@/i18n/navigation";
import { catalogHref, hiddenFields, priceRange, type CatalogFilters } from "@/lib/catalog-filters";

const pricePattern = "\\s*\\d{1,7}([.,]\\d{1,2})?\\s*";
const priceField =
  "h-11 w-24 rounded-full border-2 border-ink bg-paper px-4 text-base md:text-sm font-bold focus-visible:outline-offset-1";

export function PriceFilter({ filters }: { filters: CatalogFilters }) {
  const t = useTranslations("catalog");
  const router = useRouter();
  const active = Boolean(filters.minPrice ?? filters.maxPrice);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const range = priceRange(String(data.get("minPrice") ?? ""), String(data.get("maxPrice") ?? ""));
    router.push(catalogHref(filters, range), { scroll: false });
  }

  return (
    <form
      action=""
      onSubmit={submit}
      key={`${filters.minPrice}-${filters.maxPrice}`}
      className="flex flex-wrap items-center gap-2 py-1"
    >
      {hiddenFields(filters, ["minPrice", "maxPrice"]).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <input
        name="minPrice"
        inputMode="decimal"
        autoComplete="off"
        pattern={pricePattern}
        title={t("priceHint")}
        defaultValue={filters.minPrice}
        placeholder={t("priceFrom")}
        aria-label={t("priceFromLabel")}
        className={priceField}
      />
      <span aria-hidden className="font-extrabold">
        –
      </span>
      <input
        name="maxPrice"
        inputMode="decimal"
        autoComplete="off"
        pattern={pricePattern}
        title={t("priceHint")}
        defaultValue={filters.maxPrice}
        placeholder={t("priceTo")}
        aria-label={t("priceToLabel")}
        className={priceField}
      />
      <button type="submit" className="chip min-h-11 cursor-pointer">
        {t("priceApply")}
      </button>
      {active && (
        <Link
          href={catalogHref(filters, { minPrice: undefined, maxPrice: undefined })}
          scroll={false}
          aria-label={t("priceClear")}
          className="grid size-11 place-items-center"
        >
          <CloseCircle size={24} />
        </Link>
      )}
    </form>
  );
}
