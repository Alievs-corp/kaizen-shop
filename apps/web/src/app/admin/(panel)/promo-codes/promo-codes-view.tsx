"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Add, Edit2, Eye, TicketDiscount, Trash } from "iconsax-reactjs";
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
import { useCsvExport } from "@/hooks/use-csv-export";
import { useListState } from "@/hooks/use-list-state";
import { useNow } from "@/hooks/use-now";
import { describeError } from "@/lib/admin/api/errors";
import { promotionsApi, useDeletePromoCodeMutation, useGetPromoCodesQuery } from "@/lib/admin/api/promotions";
import { formatDateTime } from "@/lib/admin/format";
import {
  activeOptions,
  customerLabel,
  discountLabel,
  personalOptions,
  promoCodeCsv,
  promoStatus,
  usageLabel,
  type AdminPromoCode,
  type Toggle,
} from "@/lib/admin/promotions";
import { useAppDispatch } from "@/lib/admin/store";

import { PromoCodeSheet } from "./promo-code-sheet";

const column = createColumnHelper<DataTableFeatures, AdminPromoCode>();

const baseColumns: DataTableColumn<AdminPromoCode>[] = column.columns([
  column.accessor("code", {
    header: "Kod",
    meta: { label: "Kod" },
    enableHiding: false,
    cell: ({ row: { original } }) => (
      <span className="flex min-w-40 flex-col py-1">
        <span translate="no" className="font-bold break-all">
          {original.code}
        </span>
        {original.note ? <span className="text-muted-foreground break-words">{original.note}</span> : null}
      </span>
    ),
  }),
  column.accessor("discountValue", {
    header: "Endirim",
    meta: { label: "Endirim", className: "text-right whitespace-nowrap tabular-nums" },
    enableSorting: false,
    cell: ({ row }) => discountLabel(row.original),
  }),
  column.accessor("userId", {
    header: "Kimin üçün",
    meta: { label: "Kimin üçün", className: "max-lg:hidden" },
    enableSorting: false,
    cell: ({ row: { original } }) => (original.userId ? customerLabel(original.customer) : "Hamı"),
  }),
  column.accessor("usedCount", {
    header: "İşlədilib",
    meta: { label: "İşlədilib", className: "text-right whitespace-nowrap tabular-nums max-md:hidden" },
    cell: ({ row }) => usageLabel(row.original),
  }),
  column.accessor("endsAt", {
    header: "Bitir",
    meta: { label: "Bitir", className: "whitespace-nowrap tabular-nums max-lg:hidden" },
    cell: ({ row: { original } }) => (original.endsAt ? formatDateTime(original.endsAt) : "Müddətsiz"),
  }),
  column.accessor("createdAt", {
    header: "Yaradılıb",
    meta: { label: "Yaradılıb", className: "whitespace-nowrap tabular-nums max-xl:hidden" },
    cell: ({ row }) => formatDateTime(row.original.createdAt),
  }),
]);

const noCodes: AdminPromoCode[] = [];

export function PromoCodesView() {
  const canManage = useViewer().role === "ADMIN";
  const dispatch = useAppDispatch();
  const list = useListState({ sorting: [{ id: "createdAt", desc: true }] });
  const now = useNow();
  const [active, setActive] = useState<Toggle | "">("");
  const [personal, setPersonal] = useState<Toggle | "">("");
  const [opened, setOpened] = useState<AdminPromoCode | "new" | null>(null);
  const [deleting, setDeleting] = useState<AdminPromoCode | null>(null);
  const [deleteCode] = useDeletePromoCodeMutation();
  const filter = { q: list.query, active, personal, sort: list.sorting[0] ?? null };
  const { data, error, isLoading, isFetching, refetch } = useGetPromoCodesQuery(
    { ...filter, page: list.pagination.pageIndex, size: list.pagination.pageSize },
    { refetchOnMountOrArgChange: true },
  );
  const { exporting, exportCsv } = useCsvExport(
    "promo-kodlar",
    (page, size) =>
      dispatch(
        promotionsApi.endpoints.getPromoCodes.initiate(
          { ...filter, page, size },
          { subscribe: false, forceRefetch: true },
        ),
      ).unwrap(),
    (rows) => promoCodeCsv(rows, Date.now()),
  );

  const columns = useMemo<DataTableColumn<AdminPromoCode>[]>(
    () => [
      ...baseColumns,
      ...column.columns([
        column.display({
          id: "status",
          header: "Status",
          meta: { label: "Status" },
          cell: ({ row }) => {
            const { label, tone } = promoStatus(row.original, now);
            return <Badge variant={tone}>{label}</Badge>;
          },
        }),
      ]),
    ],
    [now],
  );

  const filtered = Boolean(filter.q || active || personal);

  return (
    <>
      <PageHeader
        title="Promo kodlar"
        description="Müştəri kodu səbətdə yazır. Şəxsi kod yalnız seçilmiş müştəridə işləyir və onun profilində görünür."
        actions={
          <>
            <ExportButton onClick={exportCsv} pending={exporting} disabled={!data?.totalElements} />
            {canManage ? (
              <Button onClick={() => setOpened("new")}>
                <Add />
                Yeni promo kod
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
          rows={data?.content ?? noCodes}
          rowCount={data?.totalElements ?? 0}
          getRowId={(row) => row.id}
          list={list}
          loading={isLoading}
          fetching={isFetching}
          searchPlaceholder="Kod və ya qeyd üzrə axtar"
          toolbar={
            <>
              <FilterSelect
                label="Vəziyyət"
                allLabel="Aktiv və söndürülmüş"
                value={active}
                options={activeOptions}
                onChange={(value) => {
                  setActive(value);
                  list.resetPage();
                }}
              />
              <FilterSelect
                label="Kimin üçün"
                allLabel="Bütün kodlar"
                value={personal}
                options={personalOptions}
                onChange={(value) => {
                  setPersonal(value);
                  list.resetPage();
                }}
              />
            </>
          }
          rowActions={(row) => (
            <>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`${canManage ? "Redaktə et" : "Bax"}: ${row.code}`}
                onClick={() => setOpened(row)}
              >
                {canManage ? <Edit2 /> : <Eye />}
              </Button>
              {canManage ? (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="text-destructive"
                  aria-label={`Sil: ${row.code}`}
                  onClick={() => setDeleting(row)}
                >
                  <Trash />
                </Button>
              ) : null}
            </>
          )}
          empty={
            <EmptyState
              icon={TicketDiscount}
              title={filtered ? "Seçimə uyğun promo kod tapılmadı" : "Hələ promo kod yoxdur"}
            >
              {filtered ? "Axtarışı və ya filtri dəyişin." : canManage ? "İlk promo kodu yaradın." : null}
            </EmptyState>
          }
        />
      )}
      {opened ? (
        <PromoCodeSheet
          key={opened === "new" ? "new" : opened.id}
          code={opened === "new" ? null : opened}
          canManage={canManage}
          onClose={() => setOpened(null)}
        />
      ) : null}
      {deleting ? (
        <DeleteRecordDialog
          title={deleting.code}
          conflict="Silinmədi: bu kod artıq işlədilib. Silmək əvəzinə onu söndürün."
          onDelete={() => deleteCode(deleting.id).unwrap()}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </>
  );
}
