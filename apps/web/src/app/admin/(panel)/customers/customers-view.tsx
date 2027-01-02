"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Eye, Profile2User } from "iconsax-reactjs";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { AccountStatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { useListState } from "@/hooks/use-list-state";
import {
  accountStatusOptions,
  customerCsv,
  languageLabels,
  type AccountStatus,
  type CustomerRow,
} from "@/lib/admin/accounts";
import { customersApi, useGetCustomersQuery } from "@/lib/admin/api/customers";
import { describeError } from "@/lib/admin/api/errors";
import { toCsv } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { contactOf, dateStamp, formatDateTime } from "@/lib/admin/format";
import { collectPages } from "@/lib/admin/products";
import { useAppDispatch } from "@/lib/admin/store";

const exportPageSize = 100;

const column = createColumnHelper<DataTableFeatures, CustomerRow>();

const columns: DataTableColumn<CustomerRow>[] = column.columns([
  column.accessor("name", {
    header: "Müştəri",
    meta: { label: "Müştəri" },
    enableHiding: false,
    cell: ({ row }) => (
      <Link
        href={`/admin/customers/${row.original.id}`}
        className="font-bold break-words underline-offset-4 hover:underline"
      >
        {row.original.name || "Ad yazılmayıb"}
      </Link>
    ),
  }),
  column.accessor("email", {
    header: "E-poçt",
    meta: { label: "E-poçt", className: "max-md:hidden" },
    cell: ({ row }) => <span className="break-all">{row.original.email ?? "—"}</span>,
  }),
  column.accessor("phone", {
    header: "Telefon",
    meta: { label: "Telefon", className: "whitespace-nowrap tabular-nums" },
    cell: ({ row }) => row.original.phone ?? "—",
  }),
  column.accessor("status", {
    header: "Status",
    meta: { label: "Status", className: "max-sm:hidden" },
    cell: ({ row }) => <AccountStatusBadge status={row.original.status} />,
  }),
  column.accessor("locale", {
    header: "Dil",
    meta: { label: "Dil", className: "max-lg:hidden" },
    enableSorting: false,
    cell: ({ row }) => languageLabels[row.original.locale] ?? row.original.locale,
  }),
  column.accessor("createdAt", {
    header: "Qeydiyyat",
    meta: { label: "Qeydiyyat", className: "whitespace-nowrap max-md:hidden" },
    cell: ({ row }) => formatDateTime(row.original.createdAt),
  }),
]);

const noCustomers: CustomerRow[] = [];

export function CustomersView() {
  const dispatch = useAppDispatch();
  const list = useListState({ sorting: [{ id: "createdAt", desc: true }] });
  const [status, setStatus] = useState<AccountStatus | "">("");
  const [exporting, setExporting] = useState(false);
  const filter = { q: list.query, status, sort: list.sorting[0] ?? null };
  const { data, error, isLoading, isFetching, refetch } = useGetCustomersQuery(
    { ...filter, page: list.pagination.pageIndex, size: list.pagination.pageSize },
    { refetchOnMountOrArgChange: true },
  );

  async function exportCsv() {
    setExporting(true);
    try {
      const rows = await collectPages((page) =>
        dispatch(
          customersApi.endpoints.getCustomers.initiate(
            { ...filter, page, size: exportPageSize },
            { subscribe: false, forceRefetch: true },
          ),
        ).unwrap(),
      );
      downloadCsv(`musteriler-${dateStamp()}.csv`, toCsv(customerCsv(rows)));
    } catch (failure) {
      toast.error(describeError(failure));
    } finally {
      setExporting(false);
    }
  }

  const filtered = Boolean(filter.q || status);

  return (
    <>
      <PageHeader
        title="Müştərilər"
        description="Mağazada qeydiyyatdan keçmiş müştərilərin hesabları."
        actions={<ExportButton onClick={exportCsv} pending={exporting} disabled={!data?.totalElements} />}
      />
      {error ? (
        <ErrorState message={describeError(error)} onRetry={() => refetch()} />
      ) : (
        <DataTable
          columns={columns}
          rows={data?.content ?? noCustomers}
          rowCount={data?.totalElements ?? 0}
          getRowId={(row) => row.id}
          list={list}
          loading={isLoading}
          fetching={isFetching}
          searchPlaceholder="Ad, e-poçt və ya telefon axtar"
          rowActions={(row) => (
            <Button asChild variant="ghost" size="icon-sm">
              <Link
                href={`/admin/customers/${row.id}`}
                title="Profilə bax"
                aria-label={`Profilə bax: ${row.name || contactOf(row)}`}
              >
                <Eye />
              </Link>
            </Button>
          )}
          toolbar={
            <FilterSelect
              label="Status"
              allLabel="Bütün statuslar"
              value={status}
              options={accountStatusOptions}
              onChange={(value) => {
                setStatus(value);
                list.resetPage();
              }}
              className="sm:w-44"
            />
          }
          empty={
            <EmptyState icon={Profile2User} title={filtered ? "Seçimə uyğun müştəri tapılmadı" : "Hələ müştəri yoxdur"}>
              {filtered ? "Axtarışı və ya filtri dəyişin." : null}
            </EmptyState>
          }
        />
      )}
    </>
  );
}
