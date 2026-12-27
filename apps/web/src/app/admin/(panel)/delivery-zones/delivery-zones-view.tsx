"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Add, Edit2, Trash, TruckFast } from "iconsax-reactjs";
import { useMemo, useState } from "react";

import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { DeleteRecordDialog } from "@/components/admin/delete-record-dialog";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { VisibilityBadge } from "@/components/admin/status-badge";
import { useViewer } from "@/components/admin/viewer";
import { Button } from "@/components/ui/button";
import { useListState } from "@/hooks/use-list-state";
import { describeError } from "@/lib/admin/api/errors";
import { useDeleteDeliveryZoneMutation, useGetDeliveryZonesQuery } from "@/lib/admin/api/orders";
import { toCsv } from "@/lib/admin/csv";
import { deliveryZoneCsv, type AdminDeliveryZone } from "@/lib/admin/delivery-zones";
import { downloadCsv } from "@/lib/admin/download";
import { dateStamp } from "@/lib/admin/format";
import { queryRows, visibilityOptions, type Visibility } from "@/lib/admin/list";
import { formatPrice, qepikOf } from "@/lib/money";

import { DeliveryZoneSheet } from "./delivery-zone-sheet";

const column = createColumnHelper<DataTableFeatures, AdminDeliveryZone>();

const columns: DataTableColumn<AdminDeliveryZone>[] = column.columns([
  column.accessor((row) => row.name.az, {
    id: "name",
    header: "Ad",
    meta: { label: "Ad" },
    enableHiding: false,
    cell: ({ row }) => <span className="font-bold break-words">{row.original.name.az}</span>,
  }),
  column.accessor("fee", {
    header: "Qiymət",
    meta: { label: "Qiymət", className: "text-right whitespace-nowrap tabular-nums" },
    cell: ({ row }) => formatPrice(row.original.fee),
  }),
  column.accessor("freeFrom", {
    header: "Pulsuz həddi",
    meta: { label: "Pulsuz həddi", className: "text-right whitespace-nowrap tabular-nums" },
    enableSorting: false,
    cell: ({ row: { original } }) => (original.freeFrom ? formatPrice(original.freeFrom) : "Yoxdur"),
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

const noZones: AdminDeliveryZone[] = [];

export function DeliveryZonesView() {
  const canManage = useViewer().role === "ADMIN";
  const list = useListState({ sorting: [{ id: "sortOrder", desc: false }] });
  const [visibility, setVisibility] = useState<Visibility | "">("");
  const [opened, setOpened] = useState<AdminDeliveryZone | "new" | null>(null);
  const [deleting, setDeleting] = useState<AdminDeliveryZone | null>(null);
  const [deleteZone] = useDeleteDeliveryZoneMutation();
  const { data = noZones, error, isLoading, isFetching, refetch } = useGetDeliveryZonesQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const { query, sorting, pagination } = list;

  const view = useMemo(
    () =>
      queryRows(
        visibility ? data.filter((row) => row.active === (visibility === "active")) : data,
        { search: query, sort: sorting[0] ?? null, page: pagination.pageIndex, size: pagination.pageSize },
        {
          search: (row) => [row.name.az, row.name.ru ?? "", row.name.en ?? ""],
          sort: {
            name: (row) => row.name.az,
            fee: (row) => Number(qepikOf(row.fee)),
            sortOrder: (row) => row.sortOrder,
            active: (row) => (row.active ? 0 : 1),
          },
        },
      ),
    [data, visibility, query, sorting, pagination.pageIndex, pagination.pageSize],
  );

  return (
    <>
      <PageHeader
        title="Çatdırılma"
        description="Kuryerin getdiyi ərazilər və qiymətlər. Aktiv ərazi yoxdursa, müştəri yalnız filialdan götürə bilir."
        actions={
          <>
            <ExportButton
              onClick={() => downloadCsv(`catdirilma-${dateStamp()}.csv`, toCsv(deliveryZoneCsv(view.matched)))}
              disabled={view.matched.length === 0}
            />
            {canManage ? (
              <Button onClick={() => setOpened("new")}>
                <Add />
                Yeni ərazi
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
          searchPlaceholder="Ad üzrə axtar"
          toolbar={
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
          }
          rowActions={(row) =>
            canManage ? (
              <>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Redaktə et: ${row.name.az}`}
                  onClick={() => setOpened(row)}
                >
                  <Edit2 />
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
            ) : null
          }
          empty={
            <EmptyState
              icon={TruckFast}
              title={data.length === 0 ? "Hələ ərazi yoxdur" : "Seçimə uyğun ərazi tapılmadı"}
            >
              {data.length > 0 ? "Axtarışı və ya filtri dəyişin." : canManage ? "İlk ərazini yaradın." : null}
            </EmptyState>
          }
        />
      )}
      {opened ? (
        <DeliveryZoneSheet
          key={opened === "new" ? "new" : opened.id}
          zone={opened === "new" ? null : opened}
          nextSortOrder={data.reduce((highest, item) => Math.max(highest, item.sortOrder), 0) + 1}
          onClose={() => setOpened(null)}
        />
      ) : null}
      {deleting ? (
        <DeleteRecordDialog
          title={deleting.name.az}
          onDelete={() => deleteZone(deleting.id).unwrap()}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </>
  );
}
