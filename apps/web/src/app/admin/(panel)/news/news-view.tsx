"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Add, Edit2, Note, Trash } from "iconsax-reactjs";
import Link from "next/link";
import { useMemo, useState } from "react";

import { AccentSwatch } from "@/components/admin/accent";
import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { DeleteRecordDialog } from "@/components/admin/delete-record-dialog";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useListState } from "@/hooks/use-list-state";
import { useNow } from "@/hooks/use-now";
import { newsCsv, newsStatus, newsStatuses, type NewsStatusId, statusOptions } from "@/lib/admin/activity";
import type { AdminNews } from "@/lib/admin/activity-types";
import { useDeleteNewsMutation, useGetNewsQuery } from "@/lib/admin/api/activity";
import { describeError } from "@/lib/admin/api/errors";
import { toCsv } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { dateStamp, formatDateTime } from "@/lib/admin/format";
import { queryRows } from "@/lib/admin/list";

const column = createColumnHelper<DataTableFeatures, AdminNews>();

const baseColumns: DataTableColumn<AdminNews>[] = column.columns([
  column.accessor((row) => row.title.az, {
    id: "title",
    header: "Başlıq",
    meta: { label: "Başlıq" },
    enableHiding: false,
    cell: ({ row }) => (
      <Link
        href={`/admin/news/${row.original.id}`}
        className="flex items-center gap-2 font-bold underline-offset-4 hover:underline"
      >
        <AccentSwatch accent={row.original.accent} />
        {row.original.title.az}
      </Link>
    ),
  }),
  column.accessor("slug", {
    header: "Slug",
    meta: { label: "Slug", className: "max-lg:hidden" },
    cell: ({ row }) => <span className="text-muted-foreground">{row.original.slug}</span>,
  }),
  column.accessor("publishedAt", {
    header: "Dərc tarixi",
    meta: { label: "Dərc tarixi", className: "tabular-nums whitespace-nowrap" },
    cell: ({ row }) => formatDateTime(row.original.publishedAt),
  }),
]);

const statusChoices = statusOptions<NewsStatusId>(newsStatuses);

const noRows: AdminNews[] = [];

export function NewsView() {
  const list = useListState({ sorting: [{ id: "publishedAt", desc: true }] });
  const now = useNow();
  const [status, setStatus] = useState<NewsStatusId | "">("");
  const [deleting, setDeleting] = useState<AdminNews | null>(null);
  const [deleteRecord] = useDeleteNewsMutation();
  const { data = noRows, error, isLoading, isFetching, refetch } = useGetNewsQuery();
  const { query, sorting, pagination } = list;

  const columns = useMemo<DataTableColumn<AdminNews>[]>(
    () => [
      ...baseColumns,
      ...column.columns([
        column.accessor((row) => newsStatus(row, now).label, {
          id: "status",
          header: "Status",
          meta: { label: "Status" },
          cell: ({ row }) => {
            const { label, tone } = newsStatus(row.original, now);
            return <Badge variant={tone}>{label}</Badge>;
          },
        }),
      ]),
    ],
    [now],
  );

  const view = useMemo(
    () =>
      queryRows(
        data.filter((row) => (!status || newsStatus(row, now).id === status)),
        { search: query, sort: sorting[0] ?? null, page: pagination.pageIndex, size: pagination.pageSize },
        {
          search: (row) => [row.title.az, row.title.ru ?? "", row.title.en ?? "", row.summary.az, row.slug],
          sort: {
            title: (row) => row.title.az,
            slug: (row) => row.slug,
            publishedAt: (row) => row.publishedAt,
            status: (row) => newsStatus(row, now).label,
          },
        },
      ),
    [data, status, now, query, sorting, pagination.pageIndex, pagination.pageSize],
  );

  return (
    <>
      <PageHeader
        title="Xəbərlər"
        description="Saytın xəbərləri üç dildə. Gələcək tarixli xəbər vaxtı çatanda görünür."
        actions={
          <>
            <ExportButton
              onClick={() => downloadCsv(`xeberler-${dateStamp()}.csv`, toCsv(newsCsv(view.matched, now)))}
              disabled={view.matched.length === 0}
            />
            <Button asChild>
              <Link href="/admin/news/new">
                <Add />
                Yeni xəbər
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
          searchPlaceholder="Başlıq, qısa mətn və ya slug üzrə axtar"
          toolbar={
            <>
              <FilterSelect
                label="Status"
                allLabel="Bütün statuslar"
                value={status}
                options={statusChoices}
                onChange={(value) => {
                  setStatus(value);
                  list.resetPage();
                }}
              />
            </>
          }
          rowActions={(row) => (
            <>
              <Button asChild variant="ghost" size="icon-sm">
                <Link href={`/admin/news/${row.id}`} aria-label={`Redaktə et: ${row.title.az}`}>
                  <Edit2 />
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-destructive"
                aria-label={`Sil: ${row.title.az}`}
                onClick={() => setDeleting(row)}
              >
                <Trash />
              </Button>
            </>
          )}
          empty={
            <EmptyState icon={Note} title={data.length === 0 ? "Hələ xəbər yoxdur" : "Seçimə uyğun xəbər tapılmadı"}>
              {data.length === 0 ? "İlk xəbəri yazın." : "Axtarışı və ya filtri dəyişin."}
            </EmptyState>
          }
        />
      )}
      {deleting ? (
        <DeleteRecordDialog
          title={deleting.title.az}
          onDelete={() => deleteRecord(deleting.id).unwrap()}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </>
  );
}
