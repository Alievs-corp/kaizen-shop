"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Add, DiscountShape, Edit2, Eye, Trash } from "iconsax-reactjs";
import Link from "next/link";
import { useMemo, useState } from "react";

import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { DeleteRecordDialog } from "@/components/admin/delete-record-dialog";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { useViewer } from "@/components/admin/viewer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useListState } from "@/hooks/use-list-state";
import { useNow } from "@/hooks/use-now";
import { statusOptions } from "@/lib/admin/activity";
import { describeError } from "@/lib/admin/api/errors";
import { useDeleteCampaignMutation, useGetCampaignsQuery } from "@/lib/admin/api/promotions";
import { toCsv } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { dateStamp, formatDateTime } from "@/lib/admin/format";
import { queryRows } from "@/lib/admin/list";
import {
  campaignCsv,
  campaignScopeLabels,
  campaignScopes,
  campaignStatus,
  campaignStatuses,
  coverageLabel,
  discountLabel,
  type AdminCampaign,
  type CampaignScope,
  type CampaignStatusId,
} from "@/lib/admin/promotions";

const column = createColumnHelper<DataTableFeatures, AdminCampaign>();

const baseColumns: DataTableColumn<AdminCampaign>[] = column.columns([
  column.accessor((row) => row.name.az, {
    id: "name",
    header: "Ad",
    meta: { label: "Ad" },
    enableHiding: false,
    cell: ({ row }) => (
      <Link
        href={`/admin/campaigns/${row.original.id}`}
        className="font-bold break-words underline-offset-4 hover:underline"
      >
        {row.original.name.az}
      </Link>
    ),
  }),
  column.accessor("discountValue", {
    header: "Endirim",
    meta: { label: "Endirim", className: "text-right whitespace-nowrap tabular-nums" },
    enableSorting: false,
    cell: ({ row }) => discountLabel(row.original),
  }),
  column.accessor("scope", {
    header: "Aid olduğu",
    meta: { label: "Aid olduğu", className: "max-md:hidden" },
    cell: ({ row }) => coverageLabel(row.original),
  }),
  column.accessor("startsAt", {
    header: "Başlayır",
    meta: { label: "Başlayır", className: "whitespace-nowrap tabular-nums max-lg:hidden" },
    cell: ({ row }) => formatDateTime(row.original.startsAt),
  }),
  column.accessor("endsAt", {
    header: "Bitir",
    meta: { label: "Bitir", className: "whitespace-nowrap tabular-nums max-lg:hidden" },
    cell: ({ row }) => formatDateTime(row.original.endsAt),
  }),
]);

const statusChoices = statusOptions<CampaignStatusId>(campaignStatuses);

const scopeChoices = campaignScopes.map((value) => ({ value, label: campaignScopeLabels[value] }));

const noRows: AdminCampaign[] = [];

export function CampaignsView() {
  const canManage = useViewer().role === "ADMIN";
  const list = useListState({ sorting: [{ id: "startsAt", desc: true }] });
  const now = useNow();
  const [status, setStatus] = useState<CampaignStatusId | "">("");
  const [scope, setScope] = useState<CampaignScope | "">("");
  const [deleting, setDeleting] = useState<AdminCampaign | null>(null);
  const [deleteRecord] = useDeleteCampaignMutation();
  const {
    data = noRows,
    error,
    isLoading,
    isFetching,
    refetch,
  } = useGetCampaignsQuery(undefined, { refetchOnMountOrArgChange: true });
  const { query, sorting, pagination } = list;

  const columns = useMemo<DataTableColumn<AdminCampaign>[]>(
    () => [
      ...baseColumns,
      ...column.columns([
        column.accessor((row) => campaignStatus(row, now).label, {
          id: "status",
          header: "Status",
          meta: { label: "Status" },
          cell: ({ row }) => {
            const { label, tone } = campaignStatus(row.original, now);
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
        data.filter(
          (row) => (!status || campaignStatus(row, now).id === status) && (!scope || row.scope === scope),
        ),
        { search: query, sort: sorting[0] ?? null, page: pagination.pageIndex, size: pagination.pageSize },
        {
          search: (row) => [row.name.az, row.name.ru ?? "", row.name.en ?? ""],
          sort: {
            name: (row) => row.name.az,
            scope: coverageLabel,
            startsAt: (row) => row.startsAt,
            endsAt: (row) => row.endsAt,
            status: (row) => campaignStatus(row, now).label,
          },
        },
      ),
    [data, status, scope, now, query, sorting, pagination.pageIndex, pagination.pageSize],
  );

  return (
    <>
      <PageHeader
        title="Kampaniyalar"
        description="Endirim səbətdə avtomatik tətbiq olunur, müştəri kod yazmır."
        actions={
          <>
            <ExportButton
              onClick={() =>
                downloadCsv(`kampaniyalar-${dateStamp()}.csv`, toCsv(campaignCsv(view.matched, now)))
              }
              disabled={view.matched.length === 0}
            />
            {canManage ? (
              <Button asChild>
                <Link href="/admin/campaigns/new">
                  <Add />
                  Yeni kampaniya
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
          searchPlaceholder="Kampaniyanın adı üzrə axtar"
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
              <FilterSelect
                label="Aid olduğu"
                allLabel="Hər şey"
                value={scope}
                options={scopeChoices}
                onChange={(value) => {
                  setScope(value);
                  list.resetPage();
                }}
              />
            </>
          }
          rowActions={(row) => (
            <>
              <Button asChild variant="ghost" size="icon-sm">
                <Link
                  href={`/admin/campaigns/${row.id}`}
                  aria-label={`${canManage ? "Redaktə et" : "Bax"}: ${row.name.az}`}
                >
                  {canManage ? <Edit2 /> : <Eye />}
                </Link>
              </Button>
              {canManage ? (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="text-destructive"
                  aria-label={`Sil: ${row.name.az}`}
                  onClick={() => setDeleting(row)}
                >
                  <Trash />
                </Button>
              ) : null}
            </>
          )}
          empty={
            <EmptyState
              icon={DiscountShape}
              title={data.length === 0 ? "Hələ kampaniya yoxdur" : "Seçimə uyğun kampaniya tapılmadı"}
            >
              {data.length > 0
                ? "Axtarışı və ya filtri dəyişin."
                : canManage
                  ? "İlk kampaniyanı yaradın."
                  : null}
            </EmptyState>
          }
        />
      )}
      {deleting ? (
        <DeleteRecordDialog
          title={deleting.name.az}
          onDelete={() => deleteRecord(deleting.id).unwrap()}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </>
  );
}
