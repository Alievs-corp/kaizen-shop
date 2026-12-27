"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Eye, ShoppingBag } from "iconsax-reactjs";
import Link from "next/link";
import { useMemo, useState } from "react";

import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { OrderStatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCsvExport } from "@/hooks/use-csv-export";
import { useListState } from "@/hooks/use-list-state";
import { describeError } from "@/lib/admin/api/errors";
import { ordersApi, useGetOrdersQuery, useGetPickupBranchesQuery } from "@/lib/admin/api/orders";
import { formatCount, formatDateTime } from "@/lib/admin/format";
import {
  fulfilmentLabels,
  fulfilmentOptions,
  orderCsv,
  orderStatusOptions,
  type AdminOrderRow,
} from "@/lib/admin/orders";
import { useAppDispatch } from "@/lib/admin/store";
import type { Fulfilment, OrderStatus } from "@/lib/api/types";
import { formatPrice } from "@/lib/money";

const column = createColumnHelper<DataTableFeatures, AdminOrderRow>();

const columns: DataTableColumn<AdminOrderRow>[] = column.columns([
  column.accessor("number", {
    header: "Nömrə",
    meta: { label: "Nömrə", className: "whitespace-nowrap tabular-nums" },
    enableHiding: false,
    cell: ({ row: { original } }) => (
      <Link href={`/admin/orders/${original.id}`} className="font-bold underline-offset-4 hover:underline">
        {`№${original.number}`}
      </Link>
    ),
  }),
  column.accessor("contactName", {
    header: "Alıcı",
    meta: { label: "Alıcı" },
    cell: ({ row: { original } }) => (
      <span className="flex min-w-36 flex-col py-1">
        <span className="font-bold break-words">{original.contactName}</span>
        <span className="text-muted-foreground whitespace-nowrap">{original.contactPhone}</span>
      </span>
    ),
  }),
  column.accessor("fulfilment", {
    header: "Haraya",
    meta: { label: "Haraya", className: "max-lg:hidden" },
    enableSorting: false,
    cell: ({ row: { original } }) => (
      <span className="flex flex-col py-1">
        <span className="break-words">{original.place}</span>
        <span className="text-muted-foreground">{fulfilmentLabels[original.fulfilment]}</span>
      </span>
    ),
  }),
  column.accessor("itemCount", {
    header: "Məhsul",
    meta: { label: "Məhsul sayı", className: "text-right tabular-nums max-xl:hidden" },
    enableSorting: false,
    cell: ({ row }) => formatCount(row.original.itemCount),
  }),
  column.accessor("total", {
    header: "Cəmi",
    meta: { label: "Cəmi", className: "text-right whitespace-nowrap tabular-nums" },
    cell: ({ row }) => formatPrice(row.original.total),
  }),
  column.accessor("status", {
    header: "Status",
    meta: { label: "Status" },
    cell: ({ row }) => <OrderStatusBadge status={row.original.status} />,
  }),
  column.accessor("createdAt", {
    header: "Tarix",
    meta: { label: "Tarix", className: "whitespace-nowrap tabular-nums max-md:hidden" },
    cell: ({ row }) => formatDateTime(row.original.createdAt),
  }),
]);

const noOrders: AdminOrderRow[] = [];

export function OrdersView() {
  const dispatch = useAppDispatch();
  const list = useListState({ sorting: [{ id: "createdAt", desc: true }] });
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [fulfilment, setFulfilment] = useState<Fulfilment | "">("");
  const [branchId, setBranchId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const { data: branches } = useGetPickupBranchesQuery();
  const branchOptions = useMemo(
    () => (branches ?? []).map(({ id, name }) => ({ value: id, label: name })),
    [branches],
  );
  const filter = { q: list.query, status, fulfilment, branchId, from, to, sort: list.sorting[0] ?? null };
  const { data, error, isLoading, isFetching, refetch } = useGetOrdersQuery(
    { ...filter, page: list.pagination.pageIndex, size: list.pagination.pageSize },
    { refetchOnMountOrArgChange: true, pollingInterval: 60_000, skipPollingIfUnfocused: true },
  );
  const { exporting, exportCsv } = useCsvExport(
    "sifarisler",
    (page, size) =>
      dispatch(
        ordersApi.endpoints.getOrders.initiate(
          { ...filter, page, size },
          { subscribe: false, forceRefetch: true },
        ),
      ).unwrap(),
    orderCsv,
  );
  const filtered = Boolean(filter.q || status || fulfilment || branchId || from || to);

  function change<Value>(set: (value: Value) => void) {
    return (value: Value) => {
      set(value);
      list.resetPage();
    };
  }

  return (
    <>
      <PageHeader
        title="Sifarişlər"
        description="Yeni sifarişlər özü görünür. Statusu dəyişəndə müştəriyə bildiriş gedir."
        actions={<ExportButton onClick={exportCsv} pending={exporting} disabled={!data?.totalElements} />}
      />
      {error ? (
        <ErrorState message={describeError(error)} onRetry={() => refetch()} />
      ) : (
        <DataTable
          columns={columns}
          rows={data?.content ?? noOrders}
          rowCount={data?.totalElements ?? 0}
          getRowId={(row) => row.id}
          list={list}
          loading={isLoading}
          fetching={isFetching}
          searchPlaceholder="Nömrə, ad və ya telefon üzrə axtar"
          toolbar={
            <>
              <FilterSelect
                label="Status"
                allLabel="Bütün statuslar"
                value={status}
                options={orderStatusOptions}
                onChange={change(setStatus)}
              />
              <FilterSelect
                label="Üsul"
                allLabel="Bütün üsullar"
                value={fulfilment}
                options={fulfilmentOptions}
                onChange={change(setFulfilment)}
              />
              <FilterSelect
                label="Filial"
                allLabel="Bütün filiallar"
                value={branchId}
                options={branchOptions}
                onChange={change(setBranchId)}
              />
              <label className="flex items-center gap-2">
                <span className="text-muted-foreground text-xs">Bu gündən</span>
                <Input
                  type="date"
                  value={from}
                  max={to || undefined}
                  onChange={(event) => change(setFrom)(event.target.value)}
                  className="w-40"
                />
              </label>
              <label className="flex items-center gap-2">
                <span className="text-muted-foreground text-xs">Bu günədək</span>
                <Input
                  type="date"
                  value={to}
                  min={from || undefined}
                  onChange={(event) => change(setTo)(event.target.value)}
                  className="w-40"
                />
              </label>
            </>
          }
          rowActions={(row) => (
            <Button asChild variant="ghost" size="icon-sm">
              <Link href={`/admin/orders/${row.id}`} aria-label={`Bax: №${row.number}`}>
                <Eye />
              </Link>
            </Button>
          )}
          empty={
            <EmptyState
              icon={ShoppingBag}
              title={filtered ? "Seçimə uyğun sifariş tapılmadı" : "Hələ sifariş yoxdur"}
            >
              {filtered ? "Axtarışı və ya filtri dəyişin." : null}
            </EmptyState>
          }
        />
      )}
    </>
  );
}
