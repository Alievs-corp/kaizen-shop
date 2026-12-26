"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Add, Edit2, UserRemove, UserSquare } from "iconsax-reactjs";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { AccountStatusBadge } from "@/components/admin/status-badge";
import { useViewer } from "@/components/admin/viewer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useListState } from "@/hooks/use-list-state";
import {
  accountStatusOptions,
  permissionSummary,
  staffCsv,
  staffRoleOptions,
  type AccountStatus,
  type StaffMember,
  type StaffRole,
} from "@/lib/admin/accounts";
import { describeError } from "@/lib/admin/api/errors";
import { staffApi, useGetStaffQuery } from "@/lib/admin/api/staff";
import { roleLabels } from "@/lib/admin/auth";
import { toCsv } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { dateStamp, formatDateTime } from "@/lib/admin/format";
import { collectPages } from "@/lib/admin/products";
import { useAppDispatch } from "@/lib/admin/store";

import { RemoveStaffDialog } from "./remove-staff-dialog";

const exportPageSize = 100;

const column = createColumnHelper<DataTableFeatures, StaffMember>();

function columnsFor(ownId: string): DataTableColumn<StaffMember>[] {
  return column.columns([
    column.accessor("name", {
      header: "Əməkdaş",
      meta: { label: "Əməkdaş" },
      enableHiding: false,
      cell: ({ row }) => (
        <span className="flex flex-wrap items-center gap-2">
          <Link
            href={`/admin/staff/${row.original.id}`}
            className="font-bold break-words underline-offset-4 hover:underline"
          >
            {row.original.name || "Ad yazılmayıb"}
          </Link>
          {row.original.id === ownId ? <Badge variant="outline">Siz</Badge> : null}
        </span>
      ),
    }),
    column.accessor("phone", {
      header: "Telefon",
      meta: { label: "Telefon", className: "whitespace-nowrap tabular-nums" },
    }),
    column.accessor("role", {
      header: "Rol",
      meta: { label: "Rol", className: "max-md:hidden" },
      cell: ({ row }) => roleLabels[row.original.role],
    }),
    column.accessor("status", {
      header: "Status",
      meta: { label: "Status", className: "max-sm:hidden" },
      cell: ({ row }) => <AccountStatusBadge status={row.original.status} />,
    }),
    column.accessor("permissions", {
      header: "İcazələr",
      meta: { label: "İcazələr", className: "min-w-56 max-lg:hidden" },
      enableSorting: false,
      cell: ({ row }) => permissionSummary(row.original),
    }),
    column.accessor("createdAt", {
      header: "Yaradılıb",
      meta: { label: "Yaradılıb", className: "whitespace-nowrap max-xl:hidden" },
      cell: ({ row }) => formatDateTime(row.original.createdAt),
    }),
  ]);
}

const noStaff: StaffMember[] = [];

export function StaffView() {
  const { id: ownId } = useViewer();
  const dispatch = useAppDispatch();
  const list = useListState({ sorting: [{ id: "name", desc: false }] });
  const [role, setRole] = useState<StaffRole | "">("");
  const [status, setStatus] = useState<AccountStatus | "">("");
  const [exporting, setExporting] = useState(false);
  const [removing, setRemoving] = useState<StaffMember | null>(null);
  const columns = useMemo(() => columnsFor(ownId), [ownId]);
  const filter = { q: list.query, role, status, sort: list.sorting[0] ?? null };
  const { data, error, isLoading, isFetching, refetch } = useGetStaffQuery(
    { ...filter, page: list.pagination.pageIndex, size: list.pagination.pageSize },
    { refetchOnMountOrArgChange: true },
  );

  async function exportCsv() {
    setExporting(true);
    try {
      const rows = await collectPages((page) =>
        dispatch(
          staffApi.endpoints.getStaff.initiate(
            { ...filter, page, size: exportPageSize },
            { subscribe: false, forceRefetch: true },
          ),
        ).unwrap(),
      );
      downloadCsv(`emekdaslar-${dateStamp()}.csv`, toCsv(staffCsv(rows)));
    } catch (failure) {
      toast.error(describeError(failure));
    } finally {
      setExporting(false);
    }
  }

  const filtered = Boolean(filter.q || role || status);

  return (
    <>
      <PageHeader
        title="Əməkdaşlar"
        description="Admin panelinə girişi olan hesablar və onların icazələri."
        actions={
          <>
            <ExportButton onClick={exportCsv} pending={exporting} disabled={!data?.totalElements} />
            <Button asChild>
              <Link href="/admin/staff/new">
                <Add />
                Yeni əməkdaş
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
          rows={data?.content ?? noStaff}
          rowCount={data?.totalElements ?? 0}
          getRowId={(row) => row.id}
          list={list}
          loading={isLoading}
          fetching={isFetching}
          searchPlaceholder="Ad və ya telefon axtar"
          rowActions={(row) =>
            row.id === ownId ? null : (
              <>
                <Button asChild variant="ghost" size="icon-sm">
                  <Link
                    href={`/admin/staff/${row.id}`}
                    title="Redaktə et"
                    aria-label={`Redaktə et: ${row.name || row.phone}`}
                  >
                    <Edit2 />
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="text-destructive"
                  title="Əməkdaşlıqdan çıxar"
                  aria-label={`Əməkdaşlıqdan çıxar: ${row.name || row.phone}`}
                  onClick={() => setRemoving(row)}
                >
                  <UserRemove />
                </Button>
              </>
            )
          }
          toolbar={
            <>
              <FilterSelect
                label="Rol"
                allLabel="Bütün rollar"
                value={role}
                options={staffRoleOptions}
                onChange={(value) => {
                  setRole(value);
                  list.resetPage();
                }}
                className="sm:w-40"
              />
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
            </>
          }
          empty={
            <EmptyState icon={UserSquare} title={filtered ? "Seçimə uyğun əməkdaş tapılmadı" : "Hələ əməkdaş yoxdur"}>
              {filtered ? "Axtarışı və ya filtri dəyişin." : null}
            </EmptyState>
          }
        />
      )}
      {removing ? <RemoveStaffDialog member={removing} onClose={() => setRemoving(null)} /> : null}
    </>
  );
}
