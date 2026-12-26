"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Add, Edit2, Eye, TaskSquare, Trash } from "iconsax-reactjs";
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
import { statusOptions } from "@/lib/admin/activity";
import type { AdminQuest } from "@/lib/admin/activity-types";
import { describeError } from "@/lib/admin/api/errors";
import { useDeleteQuestMutation, useGetQuestsQuery } from "@/lib/admin/api/quests";
import { toCsv } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { dateStamp, formatCount, formatDateTime } from "@/lib/admin/format";
import { queryRows } from "@/lib/admin/list";
import { questCsv, questStatus, questStatuses, type QuestStatusId } from "@/lib/admin/quests";

const column = createColumnHelper<DataTableFeatures, AdminQuest>();

const baseColumns: DataTableColumn<AdminQuest>[] = column.columns([
  column.accessor((row) => row.title.az, {
    id: "title",
    header: "Başlıq",
    meta: { label: "Başlıq" },
    enableHiding: false,
    cell: ({ row }) => (
      <Link
        href={`/admin/quests/${row.original.id}`}
        className="flex items-center gap-2 font-bold underline-offset-4 hover:underline"
      >
        <AccentSwatch accent={row.original.accent} />
        {row.original.title.az}
      </Link>
    ),
  }),
  column.accessor("pendingCount", {
    header: "Yoxlanılır",
    meta: { label: "Yoxlanılır", className: "text-right tabular-nums" },
    cell: ({ row }) =>
      row.original.pendingCount > 0 ? <Badge variant="warning">{formatCount(row.original.pendingCount)}</Badge> : "0",
  }),
  column.accessor("reward", {
    header: "Bonus",
    meta: { label: "Bonus", className: "text-right tabular-nums" },
  }),
  column.accessor("approvedCount", {
    header: "Bonus alıb",
    meta: { label: "Bonus alıb", className: "text-right tabular-nums whitespace-nowrap max-lg:hidden" },
    cell: ({ row: { original } }) =>
      original.maxWinners === null
        ? formatCount(original.approvedCount)
        : `${formatCount(original.approvedCount)} / ${formatCount(original.maxWinners)}`,
  }),
  column.accessor("closesAt", {
    header: "Bitir",
    meta: { label: "Bitir", className: "tabular-nums whitespace-nowrap max-lg:hidden" },
    cell: ({ row }) => formatDateTime(row.original.closesAt),
  }),
]);

const statusChoices = statusOptions<QuestStatusId>(questStatuses);

const noRows: AdminQuest[] = [];

export function QuestsView({ canManage }: { canManage: boolean }) {
  const list = useListState({ sorting: [{ id: "pendingCount", desc: true }] });
  const now = useNow();
  const [status, setStatus] = useState<QuestStatusId | "">("");
  const [deleting, setDeleting] = useState<AdminQuest | null>(null);
  const [deleteRecord] = useDeleteQuestMutation();
  const { data = noRows, error, isLoading, isFetching, refetch } = useGetQuestsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const { query, sorting, pagination } = list;

  const columns = useMemo<DataTableColumn<AdminQuest>[]>(
    () => [
      ...baseColumns,
      ...column.columns([
        column.accessor((row) => questStatus(row, now).label, {
          id: "status",
          header: "Status",
          meta: { label: "Status" },
          cell: ({ row }) => {
            const { label, tone } = questStatus(row.original, now);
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
        data.filter((row) => !status || questStatus(row, now).id === status),
        { search: query, sort: sorting[0] ?? null, page: pagination.pageIndex, size: pagination.pageSize },
        {
          search: (row) => [row.title.az, row.title.ru ?? "", row.title.en ?? "", row.slug],
          sort: {
            title: (row) => row.title.az,
            pendingCount: (row) => row.pendingCount,
            reward: (row) => Number(row.reward),
            approvedCount: (row) => row.approvedCount,
            closesAt: (row) => row.closesAt,
            status: (row) => questStatus(row, now).label,
          },
        },
      ),
    [data, status, now, query, sorting, pagination.pageIndex, pagination.pageSize],
  );

  return (
    <>
      <PageHeader
        title="Bonus tapşırıqları"
        description="Müştəri tapşırığı yerinə yetirib cavab göndərir, siz təsdiqləyəndə bonus alır."
        actions={
          <>
            <ExportButton
              onClick={() => downloadCsv(`tapsiriqlar-${dateStamp()}.csv`, toCsv(questCsv(view.matched, now)))}
              disabled={view.matched.length === 0}
            />
            {canManage ? (
              <Button asChild>
                <Link href="/admin/quests/new">
                  <Add />
                  Yeni tapşırıq
                </Link>
              </Button>
            ) : null}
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
          searchPlaceholder="Başlıq və ya slug üzrə axtar"
          toolbar={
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
          }
          rowActions={(row) => (
            <>
              <Button asChild variant="ghost" size="icon-sm">
                <Link href={`/admin/quests/${row.id}`} aria-label={`${canManage ? "Redaktə et" : "Bax"}: ${row.title.az}`}>
                  {canManage ? <Edit2 /> : <Eye />}
                </Link>
              </Button>
              {canManage ? (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="text-destructive"
                  aria-label={`Sil: ${row.title.az}`}
                  onClick={() => setDeleting(row)}
                >
                  <Trash />
                </Button>
              ) : null}
            </>
          )}
          empty={
            <EmptyState
              icon={TaskSquare}
              title={data.length === 0 ? "Hələ tapşırıq yoxdur" : "Seçimə uyğun tapşırıq tapılmadı"}
            >
              {data.length > 0 ? "Axtarışı və ya filtri dəyişin." : canManage ? "İlk tapşırığı yaradın." : null}
            </EmptyState>
          }
        />
      )}
      {deleting ? (
        <DeleteRecordDialog
          title={deleting.title.az}
          conflict="Silinmədi: cavablar var. Tapşırığı silmək əvəzinə gizlədin."
          onDelete={() => deleteRecord(deleting.id).unwrap()}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </>
  );
}
