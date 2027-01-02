"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Eye, People } from "iconsax-reactjs";
import { useState } from "react";
import { toast } from "sonner";

import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { FormSection } from "@/components/admin/form";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { SubmissionStatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { useListState } from "@/hooks/use-list-state";
import type { AdminQuest, AdminSubmission, SubmissionStatus } from "@/lib/admin/activity-types";
import { describeError } from "@/lib/admin/api/errors";
import { questsApi, useGetSubmissionsQuery } from "@/lib/admin/api/quests";
import { toCsv } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { contactOf, dateStamp, formatDateTime } from "@/lib/admin/format";
import { collectPages } from "@/lib/admin/products";
import { submissionCsv, submissionStatuses, submissionStatusLabels } from "@/lib/admin/quests";
import { useAppDispatch } from "@/lib/admin/store";

import { SubmissionSheet } from "./submission-sheet";

const exportPageSize = 100;

const column = createColumnHelper<DataTableFeatures, AdminSubmission>();

const columns: DataTableColumn<AdminSubmission>[] = column.columns([
  column.accessor("answer", {
    header: "Cavab",
    meta: { label: "Cavab", className: "w-full" },
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <span className="flex min-w-56 flex-col py-1">
        <span className="font-bold">{row.original.name || "Adsız müştəri"}</span>
        <span className="line-clamp-2 break-words text-muted-foreground">{row.original.answer}</span>
      </span>
    ),
  }),
  column.accessor(contactOf, {
    id: "contact",
    header: "Əlaqə",
    meta: { label: "Əlaqə", className: "tabular-nums whitespace-nowrap max-lg:hidden" },
    enableSorting: false,
  }),
  column.accessor("reward", {
    header: "Bonus",
    meta: { label: "Bonus", className: "text-right tabular-nums" },
  }),
  column.accessor("status", {
    header: "Status",
    meta: { label: "Status" },
    cell: ({ row }) => <SubmissionStatusBadge status={row.original.status} />,
  }),
  column.accessor("submittedAt", {
    header: "Göndərilib",
    meta: { label: "Göndərilib", className: "tabular-nums whitespace-nowrap max-lg:hidden" },
    cell: ({ row }) => formatDateTime(row.original.submittedAt),
  }),
]);

const statusOptions = submissionStatuses.map((value) => ({ value, label: submissionStatusLabels[value] }));

const noRows: AdminSubmission[] = [];

export function SubmissionsSection({ quest }: { quest: AdminQuest }) {
  const dispatch = useAppDispatch();
  const list = useListState({ sorting: [{ id: "submittedAt", desc: false }] });
  const [status, setStatus] = useState<SubmissionStatus | "">("PENDING");
  const [exporting, setExporting] = useState(false);
  const [opened, setOpened] = useState<AdminSubmission | null>(null);
  const filter = { questId: quest.id, q: list.query, status, sort: list.sorting[0] ?? null };
  const { data, error, isLoading, isFetching, refetch } = useGetSubmissionsQuery(
    { ...filter, page: list.pagination.pageIndex, size: list.pagination.pageSize },
    { refetchOnMountOrArgChange: true },
  );

  async function exportCsv() {
    setExporting(true);
    try {
      const rows = await collectPages((page) =>
        dispatch(
          questsApi.endpoints.getSubmissions.initiate(
            { ...filter, page, size: exportPageSize },
            { subscribe: false, forceRefetch: true },
          ),
        ).unwrap(),
      );
      downloadCsv(`${quest.slug}-${dateStamp()}.csv`, toCsv(submissionCsv(rows)));
    } catch (failure) {
      toast.error(describeError(failure));
    } finally {
      setExporting(false);
    }
  }

  const queueOnly = status === "PENDING" && !filter.q;
  const emptyTitle = queueOnly
    ? "Yoxlanılacaq cavab yoxdur"
    : status || filter.q
      ? "Seçimə uyğun cavab tapılmadı"
      : "Hələ cavab yoxdur";

  return (
    <FormSection title="Cavablar">
      {error ? (
        <ErrorState message={describeError(error)} onRetry={() => refetch()} />
      ) : (
        <DataTable
          columns={columns}
          rows={data?.content ?? noRows}
          rowCount={data?.totalElements ?? 0}
          getRowId={(row) => row.id}
          list={list}
          loading={isLoading}
          fetching={isFetching}
          searchPlaceholder="Ad, e-poçt, telefon və ya cavab üzrə axtar"
          rowActions={(row) => (
            <Button
              variant="outline"
              size="sm"
              aria-label={`Cavaba bax: ${row.name || contactOf(row) || "Adsız müştəri"}`}
              onClick={() => setOpened(row)}
            >
              <Eye />
              Bax
            </Button>
          )}
          toolbar={
            <>
              <FilterSelect
                label="Status"
                allLabel="Bütün statuslar"
                value={status}
                options={statusOptions}
                onChange={(value) => {
                  setStatus(value);
                  list.resetPage();
                }}
              />
              <ExportButton onClick={exportCsv} pending={exporting} disabled={!data?.totalElements} />
            </>
          }
          empty={
            <EmptyState icon={People} title={emptyTitle}>
              {queueOnly ? "Yoxlanılmış cavabları görmək üçün statusu dəyişin." : null}
            </EmptyState>
          }
        />
      )}
      {opened ? (
        <SubmissionSheet
          key={opened.id}
          questId={quest.id}
          submission={opened}
          onClose={() => setOpened(null)}
          onChanged={() => refetch()}
        />
      ) : null}
    </FormSection>
  );
}
