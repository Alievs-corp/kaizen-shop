import type { Metadata } from "next";
import { Add, ArrowLeft2, ArrowRight2, SearchNormal1 } from "iconsax-reactjs";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { PageHero } from "@/components/store/page-hero";
import { RequestCard } from "@/components/store/request-card";
import { RequestDesk } from "@/components/store/request-desk";
import { RetryButton } from "@/components/store/retry-button";
import { SignInDialog } from "@/components/store/sign-in-dialog";
import { Link } from "@/i18n/navigation";
import { getProductRequests } from "@/lib/api/store";
import type { ProductRequestSort } from "@/lib/api/types";
import { pageMetadata } from "@/lib/seo";
import { readTokens } from "@/lib/session";
import { maxRequestName, readRequestFilters, requestsHref } from "@/lib/wishlist";

const pageSize = 20;

const sorts: { value: ProductRequestSort; key: "mostWanted" | "newest" }[] = [
  { value: "votes_desc", key: "mostWanted" },
  { value: "created_desc", key: "newest" },
];

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/[locale]/wishlist">): Promise<Metadata> {
  const { locale } = await params;
  const { q, page } = readRequestFilters(await searchParams);
  const t = await getTranslations({ locale, namespace: "wishlist" });
  const metadata = pageMetadata({
    locale,
    path: requestsHref({ q: "", sort: "votes_desc", page }, { page }),
    title: t("title"),
    description: t("description"),
  });
  return q ? { ...metadata, robots: { index: false } } : metadata;
}

export default async function WishlistPage({ params, searchParams }: PageProps<"/[locale]/wishlist">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const filters = readRequestFilters(await searchParams);
  const { accessToken } = await readTokens();
  const [t, requests] = await Promise.all([
    getTranslations("wishlist"),
    getProductRequests(locale, { ...filters, size: pageSize }, accessToken),
  ]);
  const found = requests?.content ?? [];

  return (
    <>
      <PageHero title={t("title")} text={t("text")} kana="ウィッシュ" accent="mint">
        <a href="#new-request" className="btn btn-sun mt-6 lg:hidden">
          <Add size={20} />
          {t("newTitle")}
        </a>
      </PageHero>
      <div className="wrap grid gap-12 py-10 sm:py-14 lg:grid-cols-[1.7fr_1fr] lg:items-start lg:gap-14">
        <section aria-labelledby="popular-requests" className="min-w-0">
          <h2 id="popular-requests" className="display mb-6 text-4xl sm:text-5xl">
            {t("popular")}
          </h2>
          <form action="" role="search" className="flex gap-3">
            {filters.sort !== "votes_desc" && <input type="hidden" name="sort" value={filters.sort} />}
            <label htmlFor="request-search" className="sr-only">
              {t("search")}
            </label>
            <input
              id="request-search"
              key={filters.q}
              name="q"
              type="search"
              defaultValue={filters.q}
              maxLength={maxRequestName}
              placeholder={t("search")}
              className="field min-w-0"
            />
            <button type="submit" aria-label={t("searchButton")} className="btn btn-paper shrink-0 px-5">
              <SearchNormal1 size={20} />
            </button>
          </form>
          <div className="mt-5 mb-6 flex flex-wrap gap-2">
            {sorts.map((sort) => (
              <Link
                key={sort.value}
                href={requestsHref(filters, { sort: sort.value })}
                aria-current={filters.sort === sort.value}
                className="chip min-h-11"
                scroll={false}
              >
                {t(sort.key)}
              </Link>
            ))}
          </div>

          {requests === null && (
            <div role="alert" className="flex flex-col items-center gap-4 py-12 text-center">
              <p className="font-extrabold">{t("loadFailed")}</p>
              <RetryButton label={t("retry")} />
            </div>
          )}

          {requests && found.length === 0 && (
            <div className="flex flex-col items-center gap-4 py-8 text-center">
              <Image src="/brand/mascot.webp" alt="" width={140} height={284} className="float" />
              <p className="text-lg font-extrabold break-words">
                {filters.q ? t("notFound", { query: filters.q }) : t("empty")}
              </p>
              <a href="#new-request" className="btn btn-sun">
                {t("newTitle")}
              </a>
              {(filters.q || filters.page > 0) && (
                <Link href="/wishlist" className="chip min-h-11">
                  {t("showAll")}
                </Link>
              )}
            </div>
          )}

          {found.length > 0 && (
            <ul key={JSON.stringify(filters)} className="grid gap-4 md:grid-cols-2">
              {found.map((item, index) => (
                <li key={item.id} className="rise" style={{ ["--rise-delay" as string]: `${(index % 8) * 55}ms` }}>
                  <RequestCard item={item} />
                </li>
              ))}
            </ul>
          )}

          {requests && requests.totalPages > 1 && found.length > 0 && (
            <nav aria-label={t("pages")} className="mt-10 flex items-center justify-center gap-4">
              {filters.page > 0 && (
                <Link href={requestsHref(filters, { page: filters.page - 1 })} className="chip min-h-11">
                  <ArrowLeft2 size={18} />
                  {t("previous")}
                </Link>
              )}
              <span className="text-sm font-bold">
                {t("page", { page: filters.page + 1, total: requests.totalPages })}
              </span>
              {filters.page + 1 < requests.totalPages && (
                <Link href={requestsHref(filters, { page: filters.page + 1 })} className="chip min-h-11">
                  {t("next")}
                  <ArrowRight2 size={18} />
                </Link>
              )}
            </nav>
          )}
        </section>
        <aside className="min-w-0 lg:sticky lg:top-28">
          <RequestDesk suggestion={found.length === 0 ? filters.q : ""} personal={Boolean(accessToken)} />
        </aside>
      </div>
      <SignInDialog />
    </>
  );
}
