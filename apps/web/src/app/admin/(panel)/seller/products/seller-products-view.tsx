"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Add, Box1, BoxAdd, Edit2, Gallery } from "iconsax-reactjs";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { PageHeader } from "@/components/admin/page-header";
import { SellerError } from "@/components/admin/seller-error";
import { EmptyState } from "@/components/admin/states";
import { ProductStatusBadge, StockBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { useCsvExport } from "@/hooks/use-csv-export";
import { useListState } from "@/hooks/use-list-state";
import { sellerAreaApi, useGetSellerProductsQuery, useGetSellerProfileQuery } from "@/lib/admin/api/seller-area";
import { formatCount, formatDateTime } from "@/lib/admin/format";
import { productStatuses, productStatusLabels } from "@/lib/admin/products";
import { describeSellerError, sellerProductCsv, stockOptions, type SellerProductRow } from "@/lib/admin/seller-area";
import { useAppDispatch } from "@/lib/admin/store";
import { textOf } from "@/lib/admin/text";
import type { ProductStatus } from "@/lib/admin/types";
import type { StockStatus } from "@/lib/api/types";
import { imageVariant } from "@/lib/media";
import { formatPrice } from "@/lib/money";

import { StockSheet } from "./stock-sheet";

const column = createColumnHelper<DataTableFeatures, SellerProductRow>();

const columns: DataTableColumn<SellerProductRow>[] = column.columns([
  column.accessor((row) => textOf(row.name), {
    id: "name",
    header: "Məhsul",
    meta: { label: "Məhsul" },
    enableHiding: false,
    cell: ({ row: { original } }) => (
      <span className="flex min-w-40 items-center gap-3">
        <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-mist">
          {original.image ? (
            <Image src={imageVariant(original.image, 320)} alt="" fill unoptimized className="object-cover" />
          ) : (
            <Gallery className="size-5 text-muted-foreground" aria-hidden="true" />
          )}
        </span>
        <Link
          href={`/admin/seller/products/${original.id}`}
          className="line-clamp-2 font-bold underline-offset-4 hover:underline"
        >
          {textOf(original.name)}
        </Link>
      </span>
    ),
  }),
  column.accessor("price", {
    header: "Qiymət",
    meta: { label: "Qiymət", className: "text-right whitespace-nowrap tabular-nums max-sm:hidden" },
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
    meta: { label: "Status", className: "max-sm:hidden" },
    cell: ({ row }) => <ProductStatusBadge status={row.original.status} />,
  }),
  column.accessor("updatedAt", {
    header: "Dəyişib",
    meta: { label: "Dəyişib", className: "whitespace-nowrap max-lg:hidden" },
    cell: ({ row }) => formatDateTime(row.original.updatedAt),
  }),
]);

const statusOptions = productStatuses.map((value) => ({ value, label: productStatusLabels[value] }));

const noProducts: SellerProductRow[] = [];

export function SellerProductsView() {
  const dispatch = useAppDispatch();
  const list = useListState();
  const [status, setStatus] = useState<ProductStatus | "">("");
  const [stock, setStock] = useState<StockStatus | "">("");
  const [restocking, setRestocking] = useState<SellerProductRow | null>(null);
  const { data: profile } = useGetSellerProfileQuery();
  const filter = { q: list.query, status, stock, sort: list.sorting[0] ?? null };
  const { data, error, isLoading, isFetching, refetch } = useGetSellerProductsQuery(
    { ...filter, page: list.pagination.pageIndex, size: list.pagination.pageSize },
    { refetchOnMountOrArgChange: true },
  );
  const { exporting, exportCsv } = useCsvExport(
    "mehsullarim",
    (page, size) =>
      dispatch(
        sellerAreaApi.endpoints.getSellerProducts.initiate(
          { ...filter, page, size },
          { subscribe: false, forceRefetch: true },
        ),
      ).unwrap(),
    sellerProductCsv,
    describeSellerError,
  );
  const filtered = Boolean(filter.q || status || stock);

  if (error) return <SellerError error={error} onRetry={() => refetch()} />;

  return (
    <>
      <PageHeader
        title={profile?.name ?? "Məhsullarım"}
        description="Yeni məhsul qaralama kimi yaranır. Onu Kaizen komandası yoxlayıb saytda yayımlayır."
        actions={
          <>
            <ExportButton onClick={exportCsv} pending={exporting} disabled={!data?.totalElements} />
            <Button asChild>
              <Link href="/admin/seller/products/new">
                <Add />
                Yeni məhsul
              </Link>
            </Button>
          </>
        }
      />
      <DataTable
        columns={columns}
        rows={data?.content ?? noProducts}
        rowCount={data?.totalElements ?? 0}
        getRowId={(row) => row.id}
        list={list}
        loading={isLoading}
        fetching={isFetching}
        searchPlaceholder="Məhsul axtar"
        rowActions={(row) => (
          <>
            <Button
              variant="ghost"
              size="icon-sm"
              title="Stoku yenilə"
              aria-label={`Stoku yenilə: ${textOf(row.name)}`}
              onClick={() => setRestocking(row)}
            >
              <BoxAdd />
            </Button>
            <Button asChild variant="ghost" size="icon-sm">
              <Link
                href={`/admin/seller/products/${row.id}`}
                title="Redaktə et"
                aria-label={`Redaktə et: ${textOf(row.name)}`}
              >
                <Edit2 />
              </Link>
            </Button>
          </>
        )}
        toolbar={
          <>
            <FilterSelect
              label="Status"
              allLabel="Bütün statuslar"
              value={status}
              options={statusOptions}
              onChange={(value) => {
                setStatus(value);
                list.resetPage();
              }}
            />
            <FilterSelect
              label="Stok"
              allLabel="Bütün stoklar"
              value={stock}
              options={stockOptions}
              onChange={(value) => {
                setStock(value);
                list.resetPage();
              }}
            />
          </>
        }
        empty={
          <EmptyState icon={Box1} title={filtered ? "Seçimə uyğun məhsul tapılmadı" : "Hələ məhsulunuz yoxdur"}>
            {filtered ? "Axtarışı və ya filtrləri dəyişin." : "«Yeni məhsul» düyməsi ilə birincisini əlavə edin."}
          </EmptyState>
        }
      />
      {restocking ? <StockSheet id={restocking.id} name={textOf(restocking.name)} onClose={() => setRestocking(null)} /> : null}
    </>
  );
}
