"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Add, Edit2, MagicStar, Trash } from "iconsax-reactjs";
import Link from "next/link";
import { useMemo, useState } from "react";

import { AccentSwatch } from "@/components/admin/accent";
import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { VisibilityBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { useListState } from "@/hooks/use-list-state";
import { describeError } from "@/lib/admin/api/errors";
import { useGetFranchisesQuery } from "@/lib/admin/api/franchises";
import { toCsv } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { dateStamp, formatCount } from "@/lib/admin/format";
import { franchiseCsv } from "@/lib/admin/franchises";
import { queryRows, visibilityOptions, type Visibility } from "@/lib/admin/list";
import type { AdminFranchise } from "@/lib/admin/types";

import { DeleteFranchiseDialog } from "./delete-franchise-dialog";

const column = createColumnHelper<DataTableFeatures, AdminFranchise>();

const columns: DataTableColumn<AdminFranchise>[] = column.columns([
  column.accessor((row) => row.name.az, {
    id: "name",
    header: "Ad",
    meta: { label: "Ad" },
    enableHiding: false,
    cell: ({ row }) => (
      <Link
        href={`/admin/franchises/${row.original.id}`}
        className="flex items-center gap-2 font-bold underline-offset-4 hover:underline"
      >
        <AccentSwatch accent={row.original.accent} />
        {row.original.name.az}
      </Link>
    ),
  }),
  column.accessor("slug", {
    header: "Slug",
    meta: { label: "Slug", className: "max-lg:hidden" },
    cell: ({ row }) => <span className="text-muted-foreground">{row.original.slug}</span>,
  }),
  column.accessor("productCount", {
    header: "Məhsul",
    meta: { label: "Məhsul sayı", className: "text-right tabular-nums" },
    cell: ({ row }) => formatCount(row.original.productCount),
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

const noFranchises: AdminFranchise[] = [];

export function FranchisesView() {
  const list = useListState({ sorting: [{ id: "sortOrder", desc: false }] });
  const [visibility, setVisibility] = useState<Visibility | "">("");
  const [deleting, setDeleting] = useState<AdminFranchise | null>(null);
  const { data = noFranchises, error, isLoading, isFetching, refetch } = useGetFranchisesQuery();
  const { query, sorting, pagination } = list;

  const view = useMemo(
    () =>
      queryRows(
        visibility ? data.filter((row) => row.active === (visibility === "active")) : data,
        { search: query, sort: sorting[0] ?? null, page: pagination.pageIndex, size: pagination.pageSize },
        {
          search: (row) => [row.name.az, row.name.ru ?? "", row.name.en ?? "", row.slug],
          sort: {
            name: (row) => row.name.az,
            slug: (row) => row.slug,
            productCount: (row) => row.productCount,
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
        title="Anime kainatları"
        description="Məhsulların aid olduğu kainatlar. Aktiv kainatlar saytda görünür."
        actions={
          <>
            <ExportButton
              onClick={() => downloadCsv(`kainatlar-${dateStamp()}.csv`, toCsv(franchiseCsv(view.matched)))}
              disabled={view.matched.length === 0}
            />
            <Button asChild>
              <Link href="/admin/franchises/new">
                <Add />
                Yeni kainat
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
          searchPlaceholder="Ad və ya slug üzrə axtar"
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
                <Link href={`/admin/franchises/${row.id}`} aria-label={`Redaktə et: ${row.name.az}`}>
                  <Edit2 />
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-destructive"
                aria-label={`Sil: ${row.name.az}`}
                onClick={() => setDeleting(row)}
              >
                <Trash />
              </Button>
            </>
          )}
          empty={
            <EmptyState
              icon={MagicStar}
              title={data.length === 0 ? "Hələ kainat yoxdur" : "Seçimə uyğun kainat tapılmadı"}
            >
              {data.length === 0 ? "İlk kainatı yaradın." : "Axtarışı və ya filtri dəyişin."}
            </EmptyState>
          }
        />
      )}
      {deleting ? <DeleteFranchiseDialog franchise={deleting} onClose={() => setDeleting(null)} /> : null}
    </>
  );
}
