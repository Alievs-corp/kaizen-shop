"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { People } from "iconsax-reactjs";
import { useMemo } from "react";

import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { FormSection } from "@/components/admin/form";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { useListState } from "@/hooks/use-list-state";
import { registrationCsv } from "@/lib/admin/activity";
import type { AdminEvent, AdminParticipant } from "@/lib/admin/activity-types";
import { useGetEventRegistrationsQuery } from "@/lib/admin/api/activity";
import { describeError } from "@/lib/admin/api/errors";
import { toCsv } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { contactOf, dateStamp, formatDateTime } from "@/lib/admin/format";
import { queryRows } from "@/lib/admin/list";

const column = createColumnHelper<DataTableFeatures, AdminParticipant>();

const columns: DataTableColumn<AdminParticipant>[] = column.columns([
  column.accessor((row) => row.name ?? "", {
    id: "name",
    header: "Ad",
    meta: { label: "Ad" },
    cell: ({ row }) => row.original.name ?? <span className="text-muted-foreground">Yazılmayıb</span>,
  }),
  column.accessor(contactOf, {
    id: "contact",
    header: "Əlaqə",
    meta: { label: "Əlaqə", className: "tabular-nums whitespace-nowrap" },
  }),
  column.accessor("createdAt", {
    header: "Vaxt",
    meta: { label: "Vaxt", className: "tabular-nums whitespace-nowrap" },
    cell: ({ row }) => formatDateTime(row.original.createdAt),
  }),
]);

const noRows: AdminParticipant[] = [];

export function RegistrationsSection({ event }: { event: AdminEvent }) {
  const list = useListState({ sorting: [{ id: "createdAt", desc: false }] });
  const {
    data = noRows,
    error,
    isLoading,
    isFetching,
    refetch,
  } = useGetEventRegistrationsQuery(event.id, { refetchOnMountOrArgChange: true });
  const { query, sorting, pagination } = list;
  const view = useMemo(
    () =>
      queryRows(
        data,
        { search: query, sort: sorting[0] ?? null, page: pagination.pageIndex, size: pagination.pageSize },
        {
          search: (row) => [row.name ?? "", row.phone ?? "", row.email ?? ""],
          sort: { name: (row) => row.name ?? "", contact: contactOf, createdAt: (row) => row.createdAt },
        },
      ),
    [data, query, sorting, pagination.pageIndex, pagination.pageSize],
  );

  return (
    <FormSection title="Qeydiyyatdan keçənlər">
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
          searchPlaceholder="Ad, e-poçt və ya telefon üzrə axtar"
          toolbar={
            <ExportButton
              onClick={() => downloadCsv(`${event.slug}-${dateStamp()}.csv`, toCsv(registrationCsv(view.matched)))}
              disabled={view.matched.length === 0}
            />
          }
          empty={
            <EmptyState
              icon={People}
              title={data.length === 0 ? "Hələ heç kim qeydiyyatdan keçməyib" : "Axtarışa uyğun iştirakçı tapılmadı"}
            />
          }
        />
      )}
    </FormSection>
  );
}
