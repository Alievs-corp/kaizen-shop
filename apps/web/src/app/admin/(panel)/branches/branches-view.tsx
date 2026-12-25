"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Add, Building, Edit2, Trash } from "iconsax-reactjs";
import Link from "next/link";
import { useMemo, useState } from "react";

import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { VisibilityBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { useListState } from "@/hooks/use-list-state";
import { useGetBranchesQuery } from "@/lib/admin/api/branches";
import { describeError } from "@/lib/admin/api/errors";
import { branchCsv } from "@/lib/admin/branches";
import { toCsv } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { dateStamp } from "@/lib/admin/format";
import { queryRows, visibilityOptions, type Visibility } from "@/lib/admin/list";
import type { AdminBranch } from "@/lib/admin/types";

import { DeleteBranchDialog } from "./delete-branch-dialog";

const column = createColumnHelper<DataTableFeatures, AdminBranch>();

const columns: DataTableColumn<AdminBranch>[] = column.columns([
  column.accessor("name", {
    header: "Ad",
    meta: { label: "Ad" },
    enableHiding: false,
    cell: ({ row }) => (
      <Link href={`/admin/branches/${row.original.id}`} className="font-bold underline-offset-4 hover:underline">
        {row.original.name}
      </Link>
    ),
  }),
  column.accessor("city", {
    header: "Şəhər",
    meta: { label: "Şəhər" },
    cell: ({ row }) => row.original.city,
  }),
  column.accessor("address", {
    header: "Ünvan",
    meta: { label: "Ünvan", className: "max-xl:hidden" },
    cell: ({ row }) => row.original.address || "—",
  }),
  column.accessor("phone", {
    header: "Telefon",
    meta: { label: "Telefon", className: "whitespace-nowrap max-lg:hidden" },
    enableSorting: false,
    cell: ({ row }) => row.original.phone || "—",
  }),
  column.accessor("openingHours", {
    header: "İş saatları",
    meta: { label: "İş saatları", className: "whitespace-nowrap" },
    enableSorting: false,
    cell: ({ row }) => row.original.openingHours || "—",
  }),
  column.accessor("sortOrder", {
    header: "Sıra",
    meta: { label: "Sıra", className: "text-right tabular-nums" },
    cell: ({ row }) => row.original.sortOrder,
  }),
  column.accessor("active", {
    header: "Status",
    meta: { label: "Status" },
    cell: ({ row }) => <VisibilityBadge active={row.original.active} />,
  }),
]);

const noBranches: AdminBranch[] = [];

export function BranchesView() {
  const list = useListState({ sorting: [{ id: "sortOrder", desc: false }] });
  const [visibility, setVisibility] = useState<Visibility | "">("");
  const [deleting, setDeleting] = useState<AdminBranch | null>(null);
  const { data = noBranches, error, isLoading, isFetching, refetch } = useGetBranchesQuery();
  const { query, sorting, pagination } = list;

  const view = useMemo(
    () =>
      queryRows(
        visibility ? data.filter((row) => row.active === (visibility === "active")) : data,
        { search: query, sort: sorting[0] ?? null, page: pagination.pageIndex, size: pagination.pageSize },
        {
          search: (row) => [row.name, row.city, row.address, row.phone],
          sort: {
            name: (row) => row.name,
            city: (row) => row.city,
            address: (row) => row.address,
            sortOrder: (row) => row.sortOrder,
            active: (row) => (row.active ? 0 : 1),
          },
        },
      ),
    [data, visibility, query, sorting, pagination.pageIndex, pagination.pageSize],
  );

  return (
    <>
      <PageHeader
        title="Filiallar"
        description="Mağazaların ünvanı, iş saatları və xəritədəki yeri. Aktiv filiallar saytda görünür."
        actions={
          <>
            <ExportButton
              onClick={() => downloadCsv(`filiallar-${dateStamp()}.csv`, toCsv(branchCsv(view.matched)))}
              disabled={view.matched.length === 0}
            />
            <Button asChild>
              <Link href="/admin/branches/new">
                <Add />
                Yeni filial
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
          rows={view.rows}
          rowCount={view.matched.length}
          getRowId={(row) => row.id}
          list={{ ...list, pagination: { ...pagination, pageIndex: view.page } }}
          loading={isLoading}
          fetching={isFetching}
          searchPlaceholder="Ad, şəhər və ya ünvan üzrə axtar"
          toolbar={
            <FilterSelect
              label="Status"
              allLabel="Bütün statuslar"
              value={visibility}
              options={visibilityOptions}
              onChange={(value) => {
                setVisibility(value);
                list.resetPage();
              }}
            />
          }
          rowActions={(row) => (
            <>
              <Button asChild variant="ghost" size="icon-sm">
                <Link href={`/admin/branches/${row.id}`} aria-label={`Redaktə et: ${row.name}`}>
                  <Edit2 />
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-destructive"
                aria-label={`Sil: ${row.name}`}
                onClick={() => setDeleting(row)}
              >
                <Trash />
              </Button>
            </>
          )}
          empty={
            <EmptyState
              icon={Building}
              title={data.length === 0 ? "Hələ filial yoxdur" : "Seçimə uyğun filial tapılmadı"}
            >
              {data.length === 0 ? "İlk filialı yaradın." : "Axtarışı və ya filtri dəyişin."}
            </EmptyState>
          }
        />
      )}
      {deleting ? <DeleteBranchDialog branch={deleting} onClose={() => setDeleting(null)} /> : null}
    </>
  );
}
