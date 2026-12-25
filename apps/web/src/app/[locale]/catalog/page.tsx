import type { Metadata } from "next";
import { ArrowLeft2, ArrowRight2, SearchNormal1 } from "iconsax-reactjs";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ProductCard } from "@/components/store/product-card";
import { Link } from "@/i18n/navigation";
import { getCategories, getFranchises, getProducts } from "@/lib/api/store";
import type { ProductSort } from "@/lib/api/types";
import { catalogHref, readCatalogFilters } from "@/lib/catalog-filters";
import { catalogCanonicalPath, pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

const sorts: { value: ProductSort; key: "newest" | "popular" | "priceAsc" | "priceDesc" }[] = [
  { value: "newest", key: "newest" },
  { value: "popular", key: "popular" },
  { value: "price_asc", key: "priceAsc" },
  { value: "price_desc", key: "priceDesc" },
];

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/[locale]/catalog">): Promise<Metadata> {
  const { locale } = await params;
  const filters = readCatalogFilters(await searchParams);
  const [t, categories, franchises] = await Promise.all([
    getTranslations({ locale, namespace: "catalog" }),
    getCategories(locale),
    getFranchises(locale),
  ]);
  const names = [
    categories.find((category) => category.slug === filters.category)?.name,
    franchises.find((franchise) => franchise.slug === filters.franchise)?.name,
  ].filter((name) => name !== undefined);
  const metadata = pageMetadata({
    locale,
    path: catalogCanonicalPath(filters),
    title: names.length > 0 ? names.join(", ") : t("title"),
    description: names.length > 0 ? t("descriptionFor", { name: names.join(", ") }) : t("description"),
  });
  return filters.q ? { ...metadata, robots: { index: false } } : metadata;
}

export default async function CatalogPage({ params, searchParams }: PageProps<"/[locale]/catalog">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const query = await searchParams;
  const filters = readCatalogFilters(query);
  const [t, categories, franchises, products] = await Promise.all([
    getTranslations("catalog"),
    getCategories(locale),
    getFranchises(locale),
    getProducts(locale, { ...filters, size: 24 }),
  ]);
  const active = categories.find((category) => category.slug === filters.category);
  const tint = active?.accent ?? "cobalt";
  const rows = [
    { label: t("category"), field: "category" as const, options: categories, selected: filters.category },
    { label: t("universe"), field: "franchise" as const, options: franchises, selected: filters.franchise },
  ];

  return (
    <>
      <section className={cn(`tint-${tint} tint-field relative overflow-hidden border-b-2 border-ink`)}>
        <span aria-hidden className="shade" />
        <div aria-hidden className="halftone absolute inset-y-0 right-0 w-2/5 opacity-30" />
        <div className="wrap relative py-10 sm:py-14">
          <h1 key={active?.slug ?? "all"} className="rise display text-6xl sm:text-8xl">
            {active?.name ?? t("title")}
          </h1>
          <form action="" className="mt-6 flex max-w-xl gap-3" role="search">
            {filters.category && <input type="hidden" name="category" value={filters.category} />}
            {filters.franchise && <input type="hidden" name="franchise" value={filters.franchise} />}
            {filters.sort !== "newest" && <input type="hidden" name="sort" value={filters.sort} />}
            {filters.inStock && <input type="hidden" name="inStock" value="true" />}
            <label className="sr-only" htmlFor="catalog-search">
              {t("searchPlaceholder")}
            </label>
            <input
              id="catalog-search"
              name="q"
              type="search"
              defaultValue={filters.q}
              key={filters.q}
              placeholder={t("searchPlaceholder")}
              autoFocus={query.focus === "search"}
              className="field text-ink"
            />
            <button type="submit" className="btn btn-sun shrink-0 px-5" aria-label={t("searchButton")}>
              <SearchNormal1 size={20} />
              <span className="max-sm:hidden">{t("searchButton")}</span>
            </button>
          </form>
        </div>
      </section>

      <div className="wrap py-8">
        <div className="space-y-3">
          {rows.map((row) => (
            <div key={row.field} className="flex items-center gap-3">
              <span className="w-20 shrink-0 text-xs font-extrabold text-ink-soft uppercase">{row.label}</span>
              <div className="flex gap-2 overflow-x-auto py-1">
                <Link
                  href={catalogHref(filters, { [row.field]: undefined })}
                  aria-current={!row.selected}
                  className="chip"
                  scroll={false}
                >
                  {t("all")}
                </Link>
                {row.options.map((option) => (
                  <Link
                    key={option.id}
                    href={catalogHref(filters, { [row.field]: option.slug })}
                    aria-current={row.selected === option.slug}
                    className="chip"
                    scroll={false}
                  >
                    {option.name}
                  </Link>
                ))}
              </div>
            </div>
          ))}
          <div className="flex items-center gap-3">
            <span className="w-20 shrink-0 text-xs font-extrabold text-ink-soft uppercase">{t("sort")}</span>
            <div className="flex gap-2 overflow-x-auto py-1">
              {sorts.map((sort) => (
                <Link
                  key={sort.value}
                  href={catalogHref(filters, { sort: sort.value })}
                  aria-current={filters.sort === sort.value}
                  className="chip"
                  scroll={false}
                >
                  {t(sort.key)}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="font-extrabold" aria-live="polite">
            {t("count", { count: products.totalElements })}
          </p>
          <Link
            href={catalogHref(filters, { inStock: !filters.inStock })}
            aria-current={filters.inStock}
            className="chip"
            scroll={false}
          >
            {t("inStock")}
          </Link>
        </div>

        {products.content.length === 0 ? (
          <div className="flex flex-col items-center gap-5 py-16 text-center">
            <Image src="/brand/mascot.webp" alt="" width={140} height={284} className="float" />
            <p className="text-lg font-extrabold">{t("empty")}</p>
            <Link href="/catalog" className="btn btn-sun">
              {t("reset")}
            </Link>
          </div>
        ) : (
          <div key={JSON.stringify(filters)} className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {products.content.map((product, index) => (
              <div key={product.id} className="rise" style={{ ["--rise-delay" as string]: `${(index % 8) * 55}ms` }}>
                <ProductCard product={product} priority={index < 4} />
              </div>
            ))}
          </div>
        )}

        {products.totalPages > 1 && (
          <nav className="mt-10 flex items-center justify-center gap-4">
            {filters.page > 0 && (
              <Link href={catalogHref(filters, { page: filters.page - 1 })} className="chip">
                <ArrowLeft2 size={18} />
                {t("previous")}
              </Link>
            )}
            <span className="text-sm font-bold">
              {t("page", { page: filters.page + 1, total: products.totalPages })}
            </span>
            {filters.page + 1 < products.totalPages && (
              <Link href={catalogHref(filters, { page: filters.page + 1 })} className="chip">
                {t("next")}
                <ArrowRight2 size={18} />
              </Link>
            )}
          </nav>
        )}
      </div>
    </>
  );
}
