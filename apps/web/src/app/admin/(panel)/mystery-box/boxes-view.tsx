"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Add, Edit2, Box, Trash } from "iconsax-reactjs";
import Link from "next/link";
import { useMemo, useState } from "react";

import { AccentSwatch } from "@/components/admin/accent";
import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { VisibilityBadge } from "@/components/admin/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useListState } from "@/hooks/use-list-state";
import { describeError } from "@/lib/admin/api/errors";
import { useGetMysteryBoxesQuery } from "@/lib/admin/api/mystery-boxes";
import { toCsv } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { dateStamp } from "@/lib/admin/format";
import { queryRows, visibilityOptions, type Visibility } from "@/lib/admin/list";
import { boxProblem, boxProblemLabels, mysteryBoxCsv, seriesText } from "@/lib/admin/mystery-boxes";
import { toQepik } from "@/lib/admin/product-form";
import type { AdminMysteryBox } from "@/lib/admin/types";
import { formatPrice } from "@/lib/money";

import { DeleteBoxDialog } from "./delete-box-dialog";

const column = createColumnHelper<DataTableFeatures, AdminMysteryBox>();

const columns: DataTableColumn<AdminMysteryBox>[] = column.columns([
  column.accessor((row) => row.name.az, {
    id: "name",
    header: "Ad",
    meta: { label: "Ad" },
    enableHiding: false,
    cell: ({ row }) => (
      <Link
        href={`/admin/mystery-box/${row.original.id}`}
        className="flex items-center gap-2 font-bold underline-offset-4 hover:underline"
      >
        <AccentSwatch accent={row.original.accent} />
        {row.original.name.az}
      </Link>
    ),
  }),
  column.accessor("price", {
    header: "Qiymət",
    meta: { label: "Qiymət", className: "text-right tabular-nums" },
    cell: ({ row }) => formatPrice(row.original.price),
  }),
  column.accessor("approximateValue", {
    header: "Təxmini dəyər",
    meta: { label: "Təxmini dəyər", className: "text-right tabular-nums max-lg:hidden" },
    cell: ({ row }) => formatPrice(row.original.approximateValue),
  }),
  column.accessor("soldCount", {
    header: "Satılıb",
    meta: { label: "Satılıb", className: "text-right tabular-nums" },
    cell: ({ row }) => (row.original.seriesLimit === null ? row.original.soldCount : seriesText(row.original)),
  }),
  column.accessor("availableItems", {
    header: "Hovuz",
    meta: { label: "Hovuz" },
    cell: ({ row }) => {
      const problem = boxProblem(row.original);
      return (
        <span className="flex flex-wrap items-center gap-2 tabular-nums">
          {row.original.availableItems} / {row.original.pool.length}
          {problem ? <Badge variant="warning">{boxProblemLabels[problem]}</Badge> : null}
        </span>
      );
    },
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

type Series = "limited" | "open";

const seriesOptions: { value: Series; label: string }[] = [
  { value: "limited", label: "Məhdud seriya" },
  { value: "open", label: "Limitsiz" },
];

const noBoxes: AdminMysteryBox[] = [];

export function BoxesView() {
  const list = useListState({ sorting: [{ id: "sortOrder", desc: false }] });
  const [visibility, setVisibility] = useState<Visibility | "">("");
  const [series, setSeries] = useState<Series | "">("");
  const [deleting, setDeleting] = useState<AdminMysteryBox | null>(null);
  const { data = noBoxes, error, isLoading, isFetching, refetch } = useGetMysteryBoxesQuery();
  const { query, sorting, pagination } = list;

  const view = useMemo(
    () =>
      queryRows(
        data.filter(
          (row) =>
            (!visibility || row.active === (visibility === "active")) &&
            (!series || (row.seriesLimit !== null) === (series === "limited")),
        ),
        { search: query, sort: sorting[0] ?? null, page: pagination.pageIndex, size: pagination.pageSize },
        {
          search: (row) => [row.name.az, row.name.ru ?? "", row.name.en ?? "", row.slug],
          sort: {
            name: (row) => row.name.az,
            price: (row) => Number(toQepik(row.price)),
            approximateValue: (row) => Number(toQepik(row.approximateValue)),
            soldCount: (row) => row.soldCount,
            availableItems: (row) => row.availableItems,
            sortOrder: (row) => row.sortOrder,
            active: (row) => (row.active ? 0 : 1),
          },
        },
      ),
    [data, visibility, series, query, sorting, pagination.pageIndex, pagination.pageSize],
  );

  return (
    <>
      <PageHeader
        title="Mystery Box"
        description="Sürpriz qutular, onların tərkibi və məhdud seriyalar. Aktiv qutular saytda görünür."
        actions={
          <>
            <ExportButton
              onClick={() => downloadCsv(`mystery-box-${dateStamp()}.csv`, toCsv(mysteryBoxCsv(view.matched)))}
              disabled={view.matched.length === 0}
            />
            <Button asChild>
              <Link href="/admin/mystery-box/new">
                <Add />
                Yeni qutu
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
            <>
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
              <FilterSelect
                label="Seriya"
                allLabel="Bütün seriyalar"
                value={series}
                options={seriesOptions}
                onChange={(value) => {
                  setSeries(value);
                  list.resetPage();
                }}
              />
            </>
          }
          rowActions={(row) => (
            <>
              <Button asChild variant="ghost" size="icon-sm">
                <Link href={`/admin/mystery-box/${row.id}`} aria-label={`Redaktə et: ${row.name.az}`}>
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
              icon={Box}
              title={data.length === 0 ? "Hələ qutu yoxdur" : "Seçimə uyğun qutu tapılmadı"}
            >
              {data.length === 0 ? "İlk qutunu yaradın." : "Axtarışı və ya filtri dəyişin."}
            </EmptyState>
          }
        />
      )}
      {deleting ? <DeleteBoxDialog box={deleting} onClose={() => setDeleting(null)} /> : null}
    </>
  );
}
