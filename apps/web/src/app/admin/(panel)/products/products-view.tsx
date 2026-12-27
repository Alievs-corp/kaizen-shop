"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Add, Archive, Box1, Edit2, Gallery, Refresh2 } from "iconsax-reactjs";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { ProductStatusBadge, StockBadge } from "@/components/admin/status-badge";
import { useViewer } from "@/components/admin/viewer";
import { Button } from "@/components/ui/button";
import { useListState } from "@/hooks/use-list-state";
import { useGetCategoriesQuery } from "@/lib/admin/api/categories";
import { describeError } from "@/lib/admin/api/errors";
import { productsApi, useGetProductsQuery } from "@/lib/admin/api/products";
import { useGetAllSellersQuery } from "@/lib/admin/api/sellers";
import { bulkLimit } from "@/lib/admin/bulk";
import { categoryOptions } from "@/lib/admin/categories";
import { toCsv } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { dateStamp, formatCount, formatDateTime } from "@/lib/admin/format";
import { collectPages, productCsv, productStatuses, productStatusLabels } from "@/lib/admin/products";
import { sellerChoices } from "@/lib/admin/sellers";
import { useAppDispatch } from "@/lib/admin/store";
import { textOf } from "@/lib/admin/text";
import type { AdminProductRow, ProductFilter, ProductStatus } from "@/lib/admin/types";
import { imageVariant } from "@/lib/media";
import { formatPrice } from "@/lib/money";

import { BulkUpdateDialog } from "./bulk-update-dialog";
import { ProductStatusDialog } from "./product-status-dialog";

const exportPageSize = 100;

const column = createColumnHelper<DataTableFeatures, AdminProductRow>();

const columns: DataTableColumn<AdminProductRow>[] = column.columns([
  column.accessor((row) => textOf(row.name), {
    id: "name",
    header: "Məhsul",
    meta: { label: "Məhsul" },
    enableHiding: false,
    cell: ({ row }) => (
      <span className="flex min-w-48 items-center gap-3">
        <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-mist">
          {row.original.imageUrl ? (
            <Image src={imageVariant(row.original.imageUrl, 320)} alt="" fill unoptimized className="object-cover" />
          ) : (
            <Gallery className="size-5 text-muted-foreground" aria-hidden="true" />
          )}
        </span>
        <span className="flex min-w-0 flex-col">
          <Link
            href={`/admin/products/${row.original.id}`}
            className="line-clamp-1 font-bold underline-offset-4 hover:underline"
          >
            {textOf(row.original.name)}
          </Link>
          <span className="line-clamp-1 text-xs text-muted-foreground">{row.original.slug}</span>
        </span>
      </span>
    ),
  }),
  column.accessor((row) => textOf(row.categoryName), {
    id: "category",
    header: "Kateqoriya",
    meta: { label: "Kateqoriya" },
    cell: ({ row }) => textOf(row.original.categoryName) || "—",
  }),
  column.accessor((row) => textOf(row.franchiseName), {
    id: "franchise",
    header: "Anime",
    meta: { label: "Anime", className: "max-xl:hidden" },
    cell: ({ row }) => textOf(row.original.franchiseName) || "—",
  }),
  column.accessor((row) => row.seller?.name ?? "", {
    id: "seller",
    header: "Satıcı",
    meta: { label: "Satıcı", className: "max-lg:hidden" },
    enableSorting: false,
    cell: ({ row }) => <span className="break-words">{row.original.seller?.name ?? "Kaizen"}</span>,
  }),
  column.accessor("price", {
    header: "Qiymət",
    meta: { label: "Qiymət", className: "text-right whitespace-nowrap tabular-nums" },
    cell: ({ row }) => formatPrice(row.original.price),
  }),
  column.accessor("stock", {
    header: "Stok",
    meta: { label: "Stok", className: "whitespace-nowrap" },
    cell: ({ row }) => (
      <span className="flex items-center gap-2 tabular-nums">
        {formatCount(row.original.stock)}
        <StockBadge stock={row.original.stock} />
      </span>
    ),
  }),
  column.accessor("status", {
    header: "Status",
    meta: { label: "Status" },
    cell: ({ row }) => <ProductStatusBadge status={row.original.status} />,
  }),
  column.accessor("updatedAt", {
    header: "Dəyişib",
    meta: { label: "Dəyişib", className: "whitespace-nowrap max-xl:hidden" },
    cell: ({ row }) => formatDateTime(row.original.updatedAt),
  }),
]);

const statusOptions = productStatuses.map((value) => ({ value, label: productStatusLabels[value] }));

const noProducts: AdminProductRow[] = [];

const nothingSelected: ReadonlySet<string> = new Set();

export function ProductsView({ initialSeller }: { initialSeller: string }) {
  const admin = useViewer().role === "ADMIN";
  const dispatch = useAppDispatch();
  const list = useListState();
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState<ProductStatus | "">("");
  const [sellerId, setSellerId] = useState(admin ? initialSeller : "");
  const [exporting, setExporting] = useState(false);
  const [selected, setSelected] = useState(nothingSelected);
  const [updating, setUpdating] = useState(false);
  const [changing, setChanging] = useState<AdminProductRow | null>(null);
  const { data: categories } = useGetCategoriesQuery();
  const { data: sellers } = useGetAllSellersQuery(undefined, { skip: !admin });
  const filter: ProductFilter = { q: list.query, category, status, sellerId };
  const sort = list.sorting[0] ?? null;
  const { data, error, isLoading, isFetching, refetch } = useGetProductsQuery({
    ...filter,
    sort,
    page: list.pagination.pageIndex,
    size: list.pagination.pageSize,
  });

  const categoryChoices = useMemo(() => categoryOptions(categories ?? [], (item) => item.slug), [categories]);

  async function exportCsv() {
    setExporting(true);
    try {
      const rows = await collectPages((page) =>
        dispatch(
          productsApi.endpoints.getProducts.initiate(
            { ...filter, sort, page, size: exportPageSize },
            { subscribe: false, forceRefetch: true },
          ),
        ).unwrap(),
      );
      downloadCsv(`mehsullar-${dateStamp()}.csv`, toCsv(productCsv(rows)));
    } catch (failure) {
      toast.error(describeError(failure));
    } finally {
      setExporting(false);
    }
  }

  const filtered = Boolean(filter.q || category || status || sellerId);

  return (
    <>
      <PageHeader
        title="Məhsullar"
        description="Aktiv məhsullar saytda görünür. Qiymət və stoku birdən çox məhsulda yeniləmək üçün onları seçin."
        actions={
          <>
            <ExportButton onClick={exportCsv} pending={exporting} disabled={!data?.totalElements} />
            <Button asChild>
              <Link href="/admin/products/new">
                <Add />
                Yeni məhsul
              </Link>
            </Button>
          </>
        }
      />
      {selected.size > 0 ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border-2 border-ink bg-card px-4 py-2" role="status">
          <p className="font-bold">Seçilib: {formatCount(selected.size)}</p>
          <Button size="sm" disabled={selected.size > bulkLimit} onClick={() => setUpdating(true)}>
            Qiymət və stoku yenilə
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected(nothingSelected)}>
            Seçimi ləğv et
          </Button>
          {selected.size > bulkLimit ? (
            <p className="text-destructive">Bir dəfəyə ən çox {bulkLimit} məhsul yeniləmək olar.</p>
          ) : null}
        </div>
      ) : null}
      {error ? (
        <ErrorState message={describeError(error)} onRetry={() => refetch()} />
      ) : (
        <DataTable
          columns={columns}
          rows={data?.content ?? noProducts}
          rowCount={data?.totalElements ?? 0}
          getRowId={(row) => row.id}
          list={list}
          loading={isLoading}
          fetching={isFetching}
          searchPlaceholder="Məhsul axtar"
          selection={{ selected, onChange: setSelected, labelOf: (row) => textOf(row.name) }}
          rowActions={(row) => (
            <>
              <Button asChild variant="ghost" size="icon-sm">
                <Link href={`/admin/products/${row.id}`} aria-label={`Redaktə et: ${textOf(row.name)}`}>
                  <Edit2 />
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`${row.status === "ARCHIVED" ? "Arxivdən çıxar" : "Arxivə göndər"}: ${textOf(row.name)}`}
                onClick={() => setChanging(row)}
              >
                {row.status === "ARCHIVED" ? <Refresh2 /> : <Archive />}
              </Button>
            </>
          )}
          toolbar={
            <>
              <FilterSelect
                label="Kateqoriya"
                allLabel="Bütün kateqoriyalar"
                value={category}
                options={categoryChoices}
                onChange={(value) => {
                  setCategory(value);
                  list.resetPage();
                }}
                className="sm:w-56"
              />
              <FilterSelect
                label="Status"
                allLabel="Bütün statuslar"
                value={status}
                options={statusOptions}
                onChange={(value) => {
                  setStatus(value);
                  list.resetPage();
                }}
                className="sm:w-44"
              />
              {admin ? (
                <FilterSelect
                  label="Satıcı"
                  allLabel="Bütün satıcılar"
                  value={sellerId}
                  options={sellerChoices(sellers ?? [], null)}
                  onChange={(value) => {
                    setSellerId(value);
                    list.resetPage();
                  }}
                />
              ) : null}
            </>
          }
          empty={
            <EmptyState icon={Box1} title={filtered ? "Seçimə uyğun məhsul tapılmadı" : "Hələ məhsul yoxdur"}>
              {filtered ? "Axtarışı və ya filtrləri dəyişin." : null}
            </EmptyState>
          }
        />
      )}
      {updating ? (
        <BulkUpdateDialog
          productIds={[...selected]}
          onClose={() => setUpdating(false)}
          onDone={() => {
            setUpdating(false);
            setSelected(nothingSelected);
          }}
        />
      ) : null}
      {changing ? <ProductStatusDialog product={changing} onClose={() => setChanging(null)} /> : null}
    </>
  );
}
