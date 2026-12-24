"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Box1, Gallery } from "iconsax-reactjs";
import Image from "next/image";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { ProductStatusBadge, StockBadge } from "@/components/admin/status-badge";
import { useListState } from "@/hooks/use-list-state";
import { useGetCategoriesQuery } from "@/lib/admin/api/categories";
import { describeError } from "@/lib/admin/api/errors";
import { productsApi, useGetProductsQuery } from "@/lib/admin/api/products";
import { toCsv } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { dateStamp, formatCount, formatDateTime } from "@/lib/admin/format";
import { collectPages, productCsv, productStatuses, productStatusLabels } from "@/lib/admin/products";
import { useAppDispatch } from "@/lib/admin/store";
import { textOf } from "@/lib/admin/text";
import type { AdminProductRow, ProductFilter, ProductStatus } from "@/lib/admin/types";
import { formatPrice } from "@/lib/money";

const exportPageSize = 100;

const column = createColumnHelper<DataTableFeatures, AdminProductRow>();

const columns: DataTableColumn<AdminProductRow>[] = column.columns([
  column.accessor((row) => textOf(row.name), {
    id: "name",
    header: "Məhsul",
    meta: { label: "Məhsul" },
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <span className="flex min-w-48 items-center gap-3">
        <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-mist">
          {row.original.imageUrl ? (
            <Image src={row.original.imageUrl} alt="" fill unoptimized className="object-cover" />
          ) : (
            <Gallery className="size-5 text-muted-foreground" aria-hidden="true" />
          )}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="line-clamp-1 font-bold">{textOf(row.original.name)}</span>
          <span className="line-clamp-1 text-xs text-muted-foreground">{row.original.slug}</span>
        </span>
      </span>
    ),
  }),
  column.accessor((row) => textOf(row.categoryName), {
    id: "category",
    header: "Kateqoriya",
    meta: { label: "Kateqoriya" },
    enableSorting: false,
    cell: ({ row }) => textOf(row.original.categoryName) || "—",
  }),
  column.accessor((row) => textOf(row.franchiseName), {
    id: "franchise",
    header: "Anime",
    meta: { label: "Anime", className: "max-xl:hidden" },
    enableSorting: false,
    cell: ({ row }) => textOf(row.original.franchiseName) || "—",
  }),
  column.accessor("price", {
    header: "Qiymət",
    meta: { label: "Qiymət", className: "text-right whitespace-nowrap tabular-nums" },
    enableSorting: false,
    cell: ({ row }) => formatPrice(row.original.price),
  }),
  column.accessor("stock", {
    header: "Stok",
    meta: { label: "Stok", className: "whitespace-nowrap" },
    enableSorting: false,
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
    enableSorting: false,
    cell: ({ row }) => <ProductStatusBadge status={row.original.status} />,
  }),
  column.accessor("updatedAt", {
    header: "Dəyişib",
    meta: { label: "Dəyişib", className: "whitespace-nowrap max-xl:hidden" },
    enableSorting: false,
    cell: ({ row }) => formatDateTime(row.original.updatedAt),
  }),
]);

const statusOptions = productStatuses.map((value) => ({ value, label: productStatusLabels[value] }));

const noProducts: AdminProductRow[] = [];

export function ProductsView() {
  const dispatch = useAppDispatch();
  const list = useListState();
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState<ProductStatus | "">("");
  const [exporting, setExporting] = useState(false);
  const { data: categories } = useGetCategoriesQuery();
  const filter: ProductFilter = { q: list.query, category, status };
  const { data, error, isLoading, isFetching, refetch } = useGetProductsQuery({
    ...filter,
    page: list.pagination.pageIndex,
    size: list.pagination.pageSize,
  });

  const categoryOptions = useMemo(() => {
    const names = new Map((categories ?? []).map((item) => [item.id, item.name.az]));
    return (categories ?? [])
      .map((item) => {
        const parent = names.get(item.parentId ?? "");
        return { value: item.slug, label: parent ? `${parent} / ${item.name.az}` : item.name.az };
      })
      .sort((left, right) => left.label.localeCompare(right.label, "az"));
  }, [categories]);

  async function exportCsv() {
    setExporting(true);
    try {
      const rows = await collectPages((page) =>
        dispatch(
          productsApi.endpoints.getProducts.initiate(
            { ...filter, page, size: exportPageSize },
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

  const filtered = Boolean(filter.q || category || status);

  return (
    <>
      <PageHeader
        title="Məhsullar"
        description="Siyahı yalnız baxış üçündür. Məhsul yaratmaq və redaktə hələ hazır deyil."
        actions={<ExportButton onClick={exportCsv} pending={exporting} disabled={!data?.totalElements} />}
      />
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
          toolbar={
            <>
              <FilterSelect
                label="Kateqoriya"
                allLabel="Bütün kateqoriyalar"
                value={category}
                options={categoryOptions}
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
            </>
          }
          empty={
            <EmptyState icon={Box1} title={filtered ? "Seçimə uyğun məhsul tapılmadı" : "Hələ məhsul yoxdur"}>
              {filtered ? "Axtarışı və ya filtrləri dəyişin." : null}
            </EmptyState>
          }
        />
      )}
    </>
  );
}
