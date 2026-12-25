"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Add, Calendar, Edit2, Trash } from "iconsax-reactjs";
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
import { eventCsv, eventKindLabels, eventKinds, eventStatus, eventStatuses, type EventStatusId, statusOptions } from "@/lib/admin/activity";
import type { AdminEvent, EventKind } from "@/lib/admin/activity-types";
import { useDeleteEventMutation, useGetEventsQuery } from "@/lib/admin/api/activity";
import { describeError } from "@/lib/admin/api/errors";
import { toCsv } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { dateStamp, formatCount, formatDateTime } from "@/lib/admin/format";
import { queryRows } from "@/lib/admin/list";

const column = createColumnHelper<DataTableFeatures, AdminEvent>();

const baseColumns: DataTableColumn<AdminEvent>[] = column.columns([
  column.accessor((row) => row.title.az, {
    id: "title",
    header: "Başlıq",
    meta: { label: "Başlıq" },
    enableHiding: false,
    cell: ({ row }) => (
      <Link
        href={`/admin/events/${row.original.id}`}
        className="flex items-center gap-2 font-bold underline-offset-4 hover:underline"
      >
        <AccentSwatch accent={row.original.accent} />
        {row.original.title.az}
      </Link>
    ),
  }),
  column.accessor("kind", {
    header: "Növ",
    meta: { label: "Növ", className: "max-lg:hidden" },
    cell: ({ row }) => eventKindLabels[row.original.kind],
  }),
  column.accessor("startsAt", {
    header: "Başlayır",
    meta: { label: "Başlayır", className: "tabular-nums whitespace-nowrap" },
    cell: ({ row }) => formatDateTime(row.original.startsAt),
  }),
  column.accessor("registeredCount", {
    header: "Qeydiyyat",
    meta: { label: "Qeydiyyat", className: "text-right tabular-nums" },
    cell: ({ row }) =>
      row.original.capacity === null
        ? formatCount(row.original.registeredCount)
        : `${formatCount(row.original.registeredCount)} / ${formatCount(row.original.capacity)}`,
  }),
]);

const statusChoices = statusOptions<EventStatusId>(eventStatuses);

const kindChoices = eventKinds.map((value) => ({ value, label: eventKindLabels[value] }));

const noRows: AdminEvent[] = [];

export function EventsView() {
  const list = useListState({ sorting: [{ id: "startsAt", desc: true }] });
  const now = useNow();
  const [status, setStatus] = useState<EventStatusId | "">("");
  const [kind, setKind] = useState<EventKind | "">("");
  const [deleting, setDeleting] = useState<AdminEvent | null>(null);
  const [deleteRecord] = useDeleteEventMutation();
  const { data = noRows, error, isLoading, isFetching, refetch } = useGetEventsQuery();
  const { query, sorting, pagination } = list;

  const columns = useMemo<DataTableColumn<AdminEvent>[]>(
    () => [
      ...baseColumns,
      ...column.columns([
        column.accessor((row) => eventStatus(row, now).label, {
          id: "status",
          header: "Status",
          meta: { label: "Status" },
          cell: ({ row }) => {
            const { label, tone } = eventStatus(row.original, now);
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
        data.filter((row) => (!status || eventStatus(row, now).id === status) && (!kind || row.kind === kind)),
        { search: query, sort: sorting[0] ?? null, page: pagination.pageIndex, size: pagination.pageSize },
        {
          search: (row) => [row.title.az, row.title.ru ?? "", row.title.en ?? "", row.place.az, row.slug],
          sort: {
            title: (row) => row.title.az,
            kind: (row) => eventKindLabels[row.kind],
            startsAt: (row) => row.startsAt,
            registeredCount: (row) => row.registeredCount,
            status: (row) => eventStatus(row, now).label,
          },
        },
      ),
    [data, status, kind, now, query, sorting, pagination.pageIndex, pagination.pageSize],
  );

  return (
    <>
      <PageHeader
        title="Tədbirlər"
        description="Görüşlər, festivallar və film nümayişləri. Aktiv tədbirlər saytda görünür."
        actions={
          <>
            <ExportButton
              onClick={() => downloadCsv(`tedbirler-${dateStamp()}.csv`, toCsv(eventCsv(view.matched, now)))}
              disabled={view.matched.length === 0}
            />
            <Button asChild>
              <Link href="/admin/events/new">
                <Add />
                Yeni tədbir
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
          searchPlaceholder="Başlıq, məkan və ya slug üzrə axtar"
          toolbar={
            <>
              <FilterSelect
                label="Növ"
                allLabel="Bütün növlər"
                value={kind}
                options={kindChoices}
                onChange={(value) => {
                  setKind(value);
                  list.resetPage();
                }}
              />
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
                <Link href={`/admin/events/${row.id}`} aria-label={`Redaktə et: ${row.title.az}`}>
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
            <EmptyState icon={Calendar} title={data.length === 0 ? "Hələ tədbir yoxdur" : "Seçimə uyğun tədbir tapılmadı"}>
              {data.length === 0 ? "İlk tədbiri yaradın." : "Axtarışı və ya filtri dəyişin."}
            </EmptyState>
          }
        />
      )}
      {deleting ? (
        <DeleteRecordDialog
          title={deleting.title.az}
          conflict="Silinmədi: qeydiyyatdan keçənlər var. Tədbiri silmək əvəzinə ləğv edin və ya gizlədin."
          onDelete={() => deleteRecord(deleting.id).unwrap()}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </>
  );
}
