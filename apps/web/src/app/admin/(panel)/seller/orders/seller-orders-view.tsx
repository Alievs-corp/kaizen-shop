"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { ShoppingBag } from "iconsax-reactjs";
import { useState } from "react";

import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { PageHeader } from "@/components/admin/page-header";
import { SellerError } from "@/components/admin/seller-error";
import { EmptyState } from "@/components/admin/states";
import { OrderStatusBadge } from "@/components/admin/status-badge";
import { Input } from "@/components/ui/input";
import { useCsvExport } from "@/hooks/use-csv-export";
import { useListState } from "@/hooks/use-list-state";
import { sellerAreaApi, useGetSellerOrdersQuery } from "@/lib/admin/api/seller-area";
import { formatDateTime } from "@/lib/admin/format";
import { fulfilmentLabels } from "@/lib/admin/orders";
import {
  describeSellerError,
  sellerOrderCsv,
  sellerOrderStatusOptions,
  type SellerOrderRow,
} from "@/lib/admin/seller-area";
import { useAppDispatch } from "@/lib/admin/store";
import type { OrderStatus } from "@/lib/api/types";

const column = createColumnHelper<DataTableFeatures, SellerOrderRow>();

const columns: DataTableColumn<SellerOrderRow>[] = column.columns([
  column.accessor("orderNumber", {
    header: "Nömrə",
    meta: { label: "Nömrə", className: "font-bold whitespace-nowrap tabular-nums" },
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => `№${row.original.orderNumber}`,
  }),
  column.accessor("items", {
    header: "Məhsullarınız",
    meta: { label: "Məhsullarınız" },
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <ul className="flex min-w-36 flex-col gap-1 py-1">
        {row.original.items.map((item) => (
          <li key={item.lineId} className="break-words">
            {[item.name, item.variantName].filter(Boolean).join(", ")}
            <span className="font-bold whitespace-nowrap">{` × ${item.quantity}`}</span>
          </li>
        ))}
      </ul>
    ),
  }),
  column.accessor("status", {
    header: "Status",
    meta: { label: "Status" },
    enableSorting: false,
    cell: ({ row }) => <OrderStatusBadge status={row.original.status} />,
  }),
  column.accessor("fulfilment", {
    header: "Üsul",
    meta: { label: "Üsul", className: "max-lg:hidden" },
    enableSorting: false,
    cell: ({ row }) => fulfilmentLabels[row.original.fulfilment],
  }),
  column.accessor("orderedAt", {
    header: "Tarix",
    meta: { label: "Tarix", className: "whitespace-nowrap tabular-nums max-md:hidden" },
    enableSorting: false,
    cell: ({ row }) => formatDateTime(row.original.orderedAt),
  }),
]);

const noOrders: SellerOrderRow[] = [];

export function SellerOrdersView() {
  const dispatch = useAppDispatch();
  const list = useListState();
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const filter = { q: list.query, status, from, to };
  const { data, error, isLoading, isFetching, refetch } = useGetSellerOrdersQuery(
    { ...filter, page: list.pagination.pageIndex, size: list.pagination.pageSize },
    { refetchOnMountOrArgChange: true, pollingInterval: 60_000, skipPollingIfUnfocused: true },
  );
  const { exporting, exportCsv } = useCsvExport(
    "sifarislerim",
    (page, size) =>
      dispatch(
        sellerAreaApi.endpoints.getSellerOrders.initiate(
          { ...filter, page, size },
          { subscribe: false, forceRefetch: true },
        ),
      ).unwrap(),
    sellerOrderCsv,
    describeSellerError,
  );
  const filtered = Boolean(filter.q || status || from || to);

  if (error) return <SellerError error={error} onRetry={() => refetch()} />;

  return (
    <>
      <PageHeader
        title="Sifarişlər"
        description="Məhsullarınız olan ödənilmiş sifarişlər. Sifarişi Kaizen komandası hazırlayıb müştəriyə çatdırır."
        actions={<ExportButton onClick={exportCsv} pending={exporting} disabled={!data?.totalElements} />}
      />
      <DataTable
        columns={columns}
        rows={data?.content ?? noOrders}
        rowCount={data?.totalElements ?? 0}
        getRowId={(row) => String(row.orderNumber)}
        list={list}
        loading={isLoading}
        fetching={isFetching}
        searchPlaceholder="Sifariş nömrəsi axtar"
        toolbar={
          <>
            <FilterSelect
              label="Status"
              allLabel="Bütün statuslar"
              value={status}
              options={sellerOrderStatusOptions}
              onChange={(value) => {
                setStatus(value);
                list.resetPage();
              }}
            />
            <label className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Bu gündən</span>
              <Input
                type="date"
                value={from}
                max={to || undefined}
                onChange={(event) => {
                  setFrom(event.target.value);
                  list.resetPage();
                }}
                className="w-40"
              />
            </label>
            <label className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Bu günədək</span>
              <Input
                type="date"
                value={to}
                min={from || undefined}
                onChange={(event) => {
                  setTo(event.target.value);
                  list.resetPage();
                }}
                className="w-40"
              />
            </label>
          </>
        }
        empty={
          <EmptyState icon={ShoppingBag} title={filtered ? "Seçimə uyğun sifariş tapılmadı" : "Hələ satışınız yoxdur"}>
            {filtered ? "Axtarışı və ya filtri dəyişin." : null}
          </EmptyState>
        }
      />
    </>
  );
}
