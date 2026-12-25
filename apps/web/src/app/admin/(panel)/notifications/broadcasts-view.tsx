"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Add, NotificationBing } from "iconsax-reactjs";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { BroadcastStatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { useListState } from "@/hooks/use-list-state";
import { broadcastsApi, useGetBroadcastsQuery } from "@/lib/admin/api/broadcasts";
import { describeError } from "@/lib/admin/api/errors";
import {
  broadcastCsv,
  broadcastName,
  broadcastStatusOptions,
  channelLabels,
  channelOptions,
  type AdminBroadcast,
  type BroadcastChannel,
  type BroadcastFilter,
  type BroadcastStatus,
} from "@/lib/admin/broadcasts";
import { toCsv } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { dateStamp, formatCount, formatDateTime } from "@/lib/admin/format";
import { collectPages } from "@/lib/admin/products";
import { useAppDispatch } from "@/lib/admin/store";

const column = createColumnHelper<DataTableFeatures, AdminBroadcast>();

const columns: DataTableColumn<AdminBroadcast>[] = column.columns([
  column.accessor(broadcastName, {
    id: "title",
    header: "Bildiriş",
    meta: { label: "Bildiriş" },
    enableHiding: false,
    cell: ({ row }) => (
      <Link
        href={`/admin/notifications/${row.original.id}`}
        className="line-clamp-2 min-w-48 font-bold break-words underline-offset-4 hover:underline"
      >
        {broadcastName(row.original)}
      </Link>
    ),
  }),
  column.accessor("channel", {
    header: "Kanal",
    meta: { label: "Kanal", className: "whitespace-nowrap" },
    cell: ({ row }) => channelLabels[row.original.channel],
  }),
  column.accessor("status", {
    header: "Status",
    meta: { label: "Status" },
    cell: ({ row }) => <BroadcastStatusBadge status={row.original.status} />,
  }),
  column.accessor((row) => row.deliveries.sent, {
    id: "sent",
    header: "Göndərilib",
    meta: { label: "Göndərilib", className: "text-right whitespace-nowrap tabular-nums" },
    enableSorting: false,
    cell: ({ row }) =>
      row.original.status === "DRAFT"
        ? "—"
        : `${formatCount(row.original.deliveries.sent)} / ${formatCount(row.original.deliveries.total)}`,
  }),
  column.accessor("createdAt", {
    header: "Yaradılıb",
    meta: { label: "Yaradılıb", className: "whitespace-nowrap max-xl:hidden" },
    cell: ({ row }) => formatDateTime(row.original.createdAt),
  }),
  column.accessor("startedAt", {
    header: "Başlayıb",
    meta: { label: "Başlayıb", className: "whitespace-nowrap max-lg:hidden" },
    cell: ({ row }) => (row.original.startedAt ? formatDateTime(row.original.startedAt) : "—"),
  }),
]);

const noBroadcasts: AdminBroadcast[] = [];

export function BroadcastsView() {
  const dispatch = useAppDispatch();
  const list = useListState({ sorting: [{ id: "createdAt", desc: true }] });
  const [status, setStatus] = useState<BroadcastStatus | "">("");
  const [channel, setChannel] = useState<BroadcastChannel | "">("");
  const [exporting, setExporting] = useState(false);
  const filter: BroadcastFilter = { q: list.query, status, channel };
  const sort = list.sorting[0] ?? null;
  const { data, error, isLoading, isFetching, refetch } = useGetBroadcastsQuery(
    { ...filter, sort, page: list.pagination.pageIndex, size: list.pagination.pageSize },
    { refetchOnMountOrArgChange: true },
  );

  async function exportCsv() {
    setExporting(true);
    try {
      const rows = await collectPages((page) =>
        dispatch(
          broadcastsApi.endpoints.getBroadcasts.initiate(
            { ...filter, sort, page, size: 100 },
            { subscribe: false, forceRefetch: true },
          ),
        ).unwrap(),
      );
      downloadCsv(`bildirisler-${dateStamp()}.csv`, toCsv(broadcastCsv(rows)));
    } catch (failure) {
      toast.error(describeError(failure));
    } finally {
      setExporting(false);
    }
  }

  const filtered = Boolean(filter.q || status || channel);

  return (
    <>
      <PageHeader
        title="Bildirişlər"
        description="Razılıq vermiş müştərilərə SMS və sayt daxilində göndərişlər. «Yeni» işarəli məhsul ilk dəfə satışa çıxanda bildiriş özü yaranır."
        actions={
          <>
            <ExportButton onClick={exportCsv} pending={exporting} disabled={!data?.totalElements} />
            <Button asChild>
              <Link href="/admin/notifications/new">
                <Add />
                Yeni bildiriş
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
          rows={data?.content ?? noBroadcasts}
          rowCount={data?.totalElements ?? 0}
          getRowId={(row) => row.id}
          list={list}
          loading={isLoading}
          fetching={isFetching}
          searchPlaceholder="Başlıq və ya mətn üzrə axtar"
          toolbar={
            <>
              <FilterSelect
                label="Kanal"
                allLabel="Bütün kanallar"
                value={channel}
                options={channelOptions}
                onChange={(value) => {
                  setChannel(value);
                  list.resetPage();
                }}
                className="sm:w-44"
              />
              <FilterSelect
                label="Status"
                allLabel="Bütün statuslar"
                value={status}
                options={broadcastStatusOptions}
                onChange={(value) => {
                  setStatus(value);
                  list.resetPage();
                }}
                className="sm:w-44"
              />
            </>
          }
          empty={
            <EmptyState
              icon={NotificationBing}
              title={filtered ? "Seçimə uyğun bildiriş tapılmadı" : "Hələ bildiriş yoxdur"}
            >
              {filtered ? "Axtarışı və ya filtrləri dəyişin." : "İlk bildirişi yaradın."}
            </EmptyState>
          }
        />
      )}
    </>
  );
}
