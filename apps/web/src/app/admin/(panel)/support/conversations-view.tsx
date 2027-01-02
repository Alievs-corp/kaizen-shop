"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Messages1 } from "iconsax-reactjs";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { ConversationStatusBadge } from "@/components/admin/status-badge";
import { Badge } from "@/components/ui/badge";
import { useListState } from "@/hooks/use-list-state";
import { describeError } from "@/lib/admin/api/errors";
import { supportApi, useGetConversationsQuery } from "@/lib/admin/api/support";
import { toCsv } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { contactOf, dateStamp, formatCount, formatDateTime } from "@/lib/admin/format";
import { collectPages } from "@/lib/admin/products";
import { useAppDispatch } from "@/lib/admin/store";
import {
  assigneeOptions,
  conversationCsv,
  conversationStatusOptions,
  personName,
  type AdminConversation,
  type AssigneeFilter,
  type ConversationFilter,
  type ConversationStatus,
} from "@/lib/admin/support";

const refreshEvery = 15_000;

const column = createColumnHelper<DataTableFeatures, AdminConversation>();

const columns: DataTableColumn<AdminConversation>[] = column.columns([
  column.accessor((row) => personName(row.customer), {
    id: "customer",
    header: "Müştəri",
    meta: { label: "Müştəri" },
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <span className="flex min-w-36 flex-col">
        <Link
          href={`/admin/support/${row.original.id}`}
          className="line-clamp-1 font-bold break-all underline-offset-4 hover:underline"
        >
          {personName(row.original.customer)}
        </Link>
        {row.original.customer.name ? (
          <span className="text-xs text-muted-foreground tabular-nums">{contactOf(row.original.customer)}</span>
        ) : null}
      </span>
    ),
  }),
  column.accessor("lastMessage", {
    header: "Son mesaj",
    meta: { label: "Son mesaj" },
    enableSorting: false,
    cell: ({ row }) => (
      <span className="flex min-w-48 items-center gap-2">
        {row.original.unreadCount > 0 ? (
          <Badge variant="danger">{formatCount(row.original.unreadCount)} yeni</Badge>
        ) : null}
        <span className={row.original.unreadCount > 0 ? "line-clamp-1 font-bold break-all" : "line-clamp-1 break-all"}>
          {row.original.lastMessageAuthor === "STAFF" ? "Siz: " : ""}
          {row.original.lastMessage}
        </span>
      </span>
    ),
  }),
  column.accessor("status", {
    header: "Status",
    meta: { label: "Status" },
    cell: ({ row }) => <ConversationStatusBadge status={row.original.status} />,
  }),
  column.accessor((row) => personName(row.assignee), {
    id: "assignee",
    header: "Məsul",
    meta: { label: "Məsul", className: "max-lg:hidden" },
    enableSorting: false,
    cell: ({ row }) => personName(row.original.assignee) || "—",
  }),
  column.accessor("lastMessageAt", {
    header: "Vaxt",
    meta: { label: "Vaxt", className: "whitespace-nowrap" },
    cell: ({ row }) => formatDateTime(row.original.lastMessageAt),
  }),
]);

const noConversations: AdminConversation[] = [];

const unreadOptions = [{ value: "unread" as const, label: "Yalnız oxunmamışlar" }];

export function ConversationsView() {
  const dispatch = useAppDispatch();
  const list = useListState({ sorting: [{ id: "lastMessageAt", desc: true }] });
  const [status, setStatus] = useState<ConversationStatus | "">("");
  const [assignee, setAssignee] = useState<AssigneeFilter | "">("");
  const [unread, setUnread] = useState(false);
  const [exporting, setExporting] = useState(false);
  const filter: ConversationFilter = { q: list.query, status, assignee, unread };
  const sort = list.sorting[0] ?? null;
  const { data, currentData, error, isLoading, isFetching, refetch } = useGetConversationsQuery(
    { ...filter, sort, page: list.pagination.pageIndex, size: list.pagination.pageSize },
    { pollingInterval: refreshEvery, skipPollingIfUnfocused: true, refetchOnMountOrArgChange: true },
  );

  async function exportCsv() {
    setExporting(true);
    try {
      const rows = await collectPages((page) =>
        dispatch(
          supportApi.endpoints.getConversations.initiate(
            { ...filter, sort, page, size: 100 },
            { subscribe: false, forceRefetch: true },
          ),
        ).unwrap(),
      );
      downloadCsv(`yazismalar-${dateStamp()}.csv`, toCsv(conversationCsv(rows)));
    } catch (failure) {
      toast.error(describeError(failure));
    } finally {
      setExporting(false);
    }
  }

  const filtered = Boolean(filter.q || status || assignee || unread);

  return (
    <>
      <PageHeader
        title="Yazışmalar"
        description="Müştərilərin yazdığı mesajlar. Siyahı özü yenilənir."
        actions={<ExportButton onClick={exportCsv} pending={exporting} disabled={!data?.totalElements} />}
      />
      {error && !currentData ? (
        <ErrorState message={describeError(error)} onRetry={() => refetch()} />
      ) : (
        <DataTable
          columns={columns}
          rows={data?.content ?? noConversations}
          rowCount={data?.totalElements ?? 0}
          getRowId={(row) => row.id}
          list={list}
          loading={isLoading}
          fetching={isFetching && !currentData}
          searchPlaceholder="Ad, e-poçt, telefon və ya mesaj üzrə axtar"
          toolbar={
            <>
              <FilterSelect
                label="Status"
                allLabel="Bütün statuslar"
                value={status}
                options={conversationStatusOptions}
                onChange={(value) => {
                  setStatus(value);
                  list.resetPage();
                }}
                className="sm:w-44"
              />
              <FilterSelect
                label="Məsul"
                allLabel="Bütün əməkdaşlar"
                value={assignee}
                options={assigneeOptions}
                onChange={(value) => {
                  setAssignee(value);
                  list.resetPage();
                }}
              />
              <FilterSelect
                label="Oxunma"
                allLabel="Hamısı"
                value={unread ? "unread" : ""}
                options={unreadOptions}
                onChange={(value) => {
                  setUnread(value === "unread");
                  list.resetPage();
                }}
              />
            </>
          }
          empty={
            <EmptyState icon={Messages1} title={filtered ? "Seçimə uyğun yazışma tapılmadı" : "Hələ yazışma yoxdur"}>
              {filtered ? "Axtarışı və ya filtrləri dəyişin." : "Müştəri yazanda burada görünəcək."}
            </EmptyState>
          }
        />
      )}
    </>
  );
}
