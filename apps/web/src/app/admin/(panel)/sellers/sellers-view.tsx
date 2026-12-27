"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Add, Edit2, Shop } from "iconsax-reactjs";
import Link from "next/link";
import { useState } from "react";

import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { SellerActivityBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { useCsvExport } from "@/hooks/use-csv-export";
import { useListState } from "@/hooks/use-list-state";
import { describeError } from "@/lib/admin/api/errors";
import { sellersApi, useGetSellersQuery } from "@/lib/admin/api/sellers";
import { formatCount, formatDateTime } from "@/lib/admin/format";
import {
  sellerAccountPath,
  sellerActivityOptions,
  sellerCsv,
  sellerProductsPath,
  type AdminSeller,
  type SellerActivity,
} from "@/lib/admin/sellers";
import { useAppDispatch } from "@/lib/admin/store";
import { formatPrice } from "@/lib/money";

const column = createColumnHelper<DataTableFeatures, AdminSeller>();

const columns: DataTableColumn<AdminSeller>[] = column.columns([
  column.accessor("name", {
    header: "Mağaza",
    meta: { label: "Mağaza" },
    enableHiding: false,
    cell: ({ row: { original } }) => (
      <Link href={`/admin/sellers/${original.id}`} className="font-bold break-words underline-offset-4 hover:underline">
        {original.name}
      </Link>
    ),
  }),
  column.accessor((row) => row.owner?.phone ?? "", {
    id: "owner",
    header: "Sahibi",
    meta: { label: "Sahibi", className: "max-md:hidden" },
    enableSorting: false,
    cell: ({ row: { original } }) => (
      <span className="flex min-w-36 flex-col py-1">
        <span className="break-words">{original.owner?.name || "Ad yazılmayıb"}</span>
        <span className="whitespace-nowrap text-muted-foreground tabular-nums">{original.owner?.phone}</span>
      </span>
    ),
  }),
  column.accessor("active", {
    header: "Status",
    meta: { label: "Status" },
    enableSorting: false,
    cell: ({ row }) => <SellerActivityBadge active={row.original.active} />,
  }),
  column.accessor("productCount", {
    header: "Məhsul",
    meta: { label: "Məhsul sayı", className: "text-right tabular-nums" },
    cell: ({ row: { original } }) => (
      <Link href={sellerProductsPath(original.id)} className="underline underline-offset-4">
        {formatCount(original.productCount)}
      </Link>
    ),
  }),
  column.accessor("available", {
    header: "Ödənilə bilər",
    meta: { label: "Ödənilə bilər", className: "text-right tabular-nums whitespace-nowrap" },
    enableSorting: false,
    cell: ({ row: { original } }) => (
      <Link href={sellerAccountPath(original.id)} className="underline underline-offset-4">
        {formatPrice(original.available)}
      </Link>
    ),
  }),
  column.accessor("createdAt", {
    header: "Yaradılıb",
    meta: { label: "Yaradılıb", className: "whitespace-nowrap max-lg:hidden" },
    cell: ({ row }) => formatDateTime(row.original.createdAt),
  }),
]);

const noSellers: AdminSeller[] = [];

export function SellersView() {
  const dispatch = useAppDispatch();
  const list = useListState({ sorting: [{ id: "createdAt", desc: true }] });
  const [active, setActive] = useState<SellerActivity | "">("");
  const filter = { q: list.query, active, sort: list.sorting[0] ?? null };
  const { data, error, isLoading, isFetching, refetch } = useGetSellersQuery(
    { ...filter, page: list.pagination.pageIndex, size: list.pagination.pageSize },
    { refetchOnMountOrArgChange: true },
  );
  const { exporting, exportCsv } = useCsvExport(
    "saticilar",
    (page, size) =>
      dispatch(
        sellersApi.endpoints.getSellers.initiate({ ...filter, page, size }, { subscribe: false, forceRefetch: true }),
      ).unwrap(),
    sellerCsv,
  );
  const filtered = Boolean(filter.q || active);

  return (
    <>
      <PageHeader
        title="Satıcılar"
        description="Öz məhsulunu Kaizen-də satan mağazalar. Satıcı yalnız öz məhsullarını və satışlarını görür."
        actions={
          <>
            <ExportButton onClick={exportCsv} pending={exporting} disabled={!data?.totalElements} />
            <Button asChild>
              <Link href="/admin/sellers/new">
                <Add />
                Yeni satıcı
              </Link>
            </Button>
          </>
        }
      />
      {error ? (
        <ErrorState message={describeError(error)} onRetry={() => refetch()} />
      ) : (
        <DataTable
          columns={columns}
          rows={data?.content ?? noSellers}
          rowCount={data?.totalElements ?? 0}
          getRowId={(row) => row.id}
          list={list}
          loading={isLoading}
          fetching={isFetching}
          searchPlaceholder="Mağaza, ad və ya telefon axtar"
          rowActions={(row) => (
            <Button asChild variant="ghost" size="icon-sm">
              <Link href={`/admin/sellers/${row.id}`} aria-label={`Redaktə et: ${row.name}`}>
                <Edit2 />
              </Link>
            </Button>
          )}
          toolbar={
            <FilterSelect
              label="Status"
              allLabel="Bütün statuslar"
              value={active}
              options={sellerActivityOptions}
              onChange={(value) => {
                setActive(value);
                list.resetPage();
              }}
            />
          }
          empty={
            <EmptyState icon={Shop} title={filtered ? "Seçimə uyğun satıcı tapılmadı" : "Hələ satıcı yoxdur"}>
              {filtered ? "Axtarışı və ya filtri dəyişin." : null}
            </EmptyState>
          }
        />
      )}
    </>
  );
}
