"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Add, Edit2, Gift, Trash } from "iconsax-reactjs";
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
import { giveawayCsv, giveawayKindLabels, giveawayKinds, giveawayStatus, giveawayStatuses, type GiveawayStatusId, statusOptions } from "@/lib/admin/activity";
import type { AdminGiveaway, GiveawayKind } from "@/lib/admin/activity-types";
import { useDeleteGiveawayMutation, useGetGiveawaysQuery } from "@/lib/admin/api/activity";
import { describeError } from "@/lib/admin/api/errors";
import { toCsv } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { dateStamp, formatCount, formatDateTime } from "@/lib/admin/format";
import { queryRows } from "@/lib/admin/list";

const column = createColumnHelper<DataTableFeatures, AdminGiveaway>();

const baseColumns: DataTableColumn<AdminGiveaway>[] = column.columns([
  column.accessor((row) => row.title.az, {
    id: "title",
    header: "Başlıq",
    meta: { label: "Başlıq" },
    enableHiding: false,
    cell: ({ row }) => (
      <Link
        href={`/admin/giveaways/${row.original.id}`}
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
    cell: ({ row }) => giveawayKindLabels[row.original.kind],
  }),
  column.accessor("closesAt", {
    header: "Bitir",
    meta: { label: "Bitir", className: "tabular-nums whitespace-nowrap" },
    cell: ({ row }) => formatDateTime(row.original.closesAt),
  }),
  column.accessor("entryCount", {
    header: "İştirakçı",
    meta: { label: "İştirakçı", className: "text-right tabular-nums" },
    cell: ({ row }) => formatCount(row.original.entryCount),
  }),
  column.accessor("winnerCount", {
    header: "Qalib",
    meta: { label: "Qalib sayı", className: "text-right tabular-nums max-lg:hidden" },
    cell: ({ row }) => formatCount(row.original.winnerCount),
  }),
]);

const statusChoices = statusOptions<GiveawayStatusId>(giveawayStatuses);

const kindChoices = giveawayKinds.map((value) => ({ value, label: giveawayKindLabels[value] }));

const noRows: AdminGiveaway[] = [];

export function GiveawaysView() {
  const list = useListState({ sorting: [{ id: "closesAt", desc: true }] });
  const now = useNow();
  const [status, setStatus] = useState<GiveawayStatusId | "">("");
  const [kind, setKind] = useState<GiveawayKind | "">("");
  const [deleting, setDeleting] = useState<AdminGiveaway | null>(null);
  const [deleteRecord] = useDeleteGiveawayMutation();
  const { data = noRows, error, isLoading, isFetching, refetch } = useGetGiveawaysQuery();
  const { query, sorting, pagination } = list;

  const columns = useMemo<DataTableColumn<AdminGiveaway>[]>(
    () => [
      ...baseColumns,
      ...column.columns([
        column.accessor((row) => giveawayStatus(row, now).label, {
          id: "status",
          header: "Status",
          meta: { label: "Status" },
          cell: ({ row }) => {
            const { label, tone } = giveawayStatus(row.original, now);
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
        data.filter((row) => (!status || giveawayStatus(row, now).id === status) && (!kind || row.kind === kind)),
        { search: query, sort: sorting[0] ?? null, page: pagination.pageIndex, size: pagination.pageSize },
        {
          search: (row) => [row.title.az, row.title.ru ?? "", row.title.en ?? "", row.prize.az, row.slug],
          sort: {
            title: (row) => row.title.az,
            kind: (row) => giveawayKindLabels[row.kind],
            closesAt: (row) => row.closesAt,
            entryCount: (row) => row.entryCount,
            winnerCount: (row) => row.winnerCount,
            status: (row) => giveawayStatus(row, now).label,
          },
        },
      ),
    [data, status, kind, now, query, sorting, pagination.pageIndex, pagination.pageSize],
  );

  return (
    <>
      <PageHeader
        title="Çəkilişlər"
        description="Hədiyyə çəkilişləri və müsabiqələr. Qaliblər iştirak bağlandıqdan sonra seçilir."
        actions={
          <>
            <ExportButton
              onClick={() => downloadCsv(`cekilisler-${dateStamp()}.csv`, toCsv(giveawayCsv(view.matched, now)))}
              disabled={view.matched.length === 0}
            />
            <Button asChild>
              <Link href="/admin/giveaways/new">
                <Add />
                Yeni çəkiliş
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
          searchPlaceholder="Başlıq, mükafat və ya slug üzrə axtar"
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
                <Link href={`/admin/giveaways/${row.id}`} aria-label={`Redaktə et: ${row.title.az}`}>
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
            <EmptyState icon={Gift} title={data.length === 0 ? "Hələ çəkiliş yoxdur" : "Seçimə uyğun çəkiliş tapılmadı"}>
              {data.length === 0 ? "İlk çəkilişi yaradın." : "Axtarışı və ya filtri dəyişin."}
            </EmptyState>
          }
        />
      )}
      {deleting ? (
        <DeleteRecordDialog
          title={deleting.title.az}
          conflict="Silinmədi: iştirakçılar var. Çəkilişi silmək əvəzinə gizlədin."
          onDelete={() => deleteRecord(deleting.id).unwrap()}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </>
  );
}
