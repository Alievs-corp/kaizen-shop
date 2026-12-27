"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Add, Card, Eye, Setting2 } from "iconsax-reactjs";
import { useMemo, useState } from "react";

import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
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
import { promotionsApi, useGetCertificatesQuery } from "@/lib/admin/api/promotions";
import { formatDateTime } from "@/lib/admin/format";
import {
  activeOptions,
  certificateCsv,
  certificateSource,
  certificateSourceOptions,
  certificateStatus,
  type AdminCertificate,
  type Toggle,
} from "@/lib/admin/promotions";
import { useAppDispatch } from "@/lib/admin/store";
import { formatPrice } from "@/lib/money";

import { CertificateSheet } from "./certificate-sheet";
import { IssueSheet } from "./issue-sheet";
import { SalesSheet } from "./sales-sheet";

const column = createColumnHelper<DataTableFeatures, AdminCertificate>();

const baseColumns: DataTableColumn<AdminCertificate>[] = column.columns([
  column.accessor("ending", {
    header: "Kodun sonu",
    meta: { label: "Kodun sonu" },
    enableHiding: false,
    enableSorting: false,
    cell: ({ row: { original } }) => (
      <span className="flex min-w-32 flex-col py-1">
        <span translate="no" className="font-bold">
          {original.ending}
        </span>
        {original.purchased ? (
          <span className="text-muted-foreground">{certificateSource(original)}</span>
        ) : null}
        {original.note ? <span className="text-muted-foreground break-words">{original.note}</span> : null}
      </span>
    ),
  }),
  column.accessor("amount", {
    header: "Məbləğ",
    meta: { label: "Məbləğ", className: "text-right whitespace-nowrap tabular-nums" },
    cell: ({ row }) => formatPrice(row.original.amount),
  }),
  column.accessor("balance", {
    header: "Qalıq",
    meta: { label: "Qalıq", className: "text-right whitespace-nowrap tabular-nums" },
    cell: ({ row }) => formatPrice(row.original.balance),
  }),
  column.accessor("expiresAt", {
    header: "Son vaxt",
    meta: { label: "Son vaxt", className: "whitespace-nowrap tabular-nums max-lg:hidden" },
    cell: ({ row: { original } }) => (original.expiresAt ? formatDateTime(original.expiresAt) : "Müddətsiz"),
  }),
  column.accessor("createdAt", {
    header: "Yaradılıb",
    meta: { label: "Yaradılıb", className: "whitespace-nowrap tabular-nums max-lg:hidden" },
    cell: ({ row }) => formatDateTime(row.original.createdAt),
  }),
]);

const noCertificates: AdminCertificate[] = [];

export function CertificatesView() {
  const canManage = useViewer().role === "ADMIN";
  const dispatch = useAppDispatch();
  const list = useListState({ sorting: [{ id: "createdAt", desc: true }] });
  const now = useNow();
  const [active, setActive] = useState<Toggle | "">("");
  const [purchased, setPurchased] = useState<Toggle | "">("");
  const [issuing, setIssuing] = useState(false);
  const [selling, setSelling] = useState(false);
  const [openedId, setOpenedId] = useState<string | null>(null);
  const filter = { q: list.query, active, purchased, sort: list.sorting[0] ?? null };
  const { data, error, isLoading, isFetching, refetch } = useGetCertificatesQuery(
    { ...filter, page: list.pagination.pageIndex, size: list.pagination.pageSize },
    { refetchOnMountOrArgChange: true },
  );
  const opened = data?.content.find(({ id }) => id === openedId);
  const { exporting, exportCsv } = useCsvExport(
    "sertifikatlar",
    (page, size) =>
      dispatch(
        promotionsApi.endpoints.getCertificates.initiate(
          { ...filter, page, size },
          { subscribe: false, forceRefetch: true },
        ),
      ).unwrap(),
    (rows) => certificateCsv(rows, Date.now()),
  );

  const columns = useMemo<DataTableColumn<AdminCertificate>[]>(
    () => [
      ...baseColumns,
      ...column.columns([
        column.display({
          id: "status",
          header: "Status",
          meta: { label: "Status" },
          cell: ({ row }) => {
            const { label, tone } = certificateStatus(row.original, now);
            return <Badge variant={tone}>{label}</Badge>;
          },
        }),
      ]),
    ],
    [now],
  );

  const filtered = Boolean(filter.q || active || purchased);

  return (
    <>
      <PageHeader
        title="Hədiyyə sertifikatları"
        description="Burada kodun yalnız son 4 simvolu görünür. Onlayn alınan sertifikatın kodunu yalnız alıcısı açır."
        actions={
          <>
            <ExportButton onClick={exportCsv} pending={exporting} disabled={!data?.totalElements} />
            {canManage ? (
              <>
                <Button variant="outline" onClick={() => setSelling(true)}>
                  <Setting2 />
                  Onlayn satış
                </Button>
                <Button onClick={() => setIssuing(true)}>
                  <Add />
                  Yeni sertifikat
                </Button>
              </>
            ) : null}
          </>
        }
      />
      {error ? (
        <ErrorState message={describeError(error)} onRetry={() => refetch()} />
      ) : (
        <DataTable
          columns={columns}
          rows={data?.content ?? noCertificates}
          rowCount={data?.totalElements ?? 0}
          getRowId={(row) => row.id}
          list={list}
          loading={isLoading}
          fetching={isFetching}
          searchPlaceholder="Kodun son 4 simvolu və ya qeyd"
          toolbar={
            <>
              <FilterSelect
                label="Mənbə"
                allLabel="Bütün mənbələr"
                value={purchased}
                options={certificateSourceOptions}
                onChange={(value) => {
                  setPurchased(value);
                  list.resetPage();
                }}
              />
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
            </>
          }
          rowActions={(row) => (
            <Button
              variant="outline"
              size="sm"
              aria-label={`Sertifikata bax: ${row.ending}`}
              onClick={() => setOpenedId(row.id)}
            >
              <Eye />
              Bax
            </Button>
          )}
          empty={
            <EmptyState
              icon={Card}
              title={filtered ? "Seçimə uyğun sertifikat tapılmadı" : "Hələ sertifikat yoxdur"}
            >
              {filtered ? "Axtarışı və ya filtri dəyişin." : canManage ? "İlk sertifikatı yaradın." : null}
            </EmptyState>
          }
        />
      )}
      {issuing ? <IssueSheet onClose={() => setIssuing(false)} /> : null}
      {selling ? <SalesSheet onClose={() => setSelling(false)} /> : null}
      {opened ? (
        <CertificateSheet
          key={opened.id}
          certificate={opened}
          canManage={canManage}
          onClose={() => setOpenedId(null)}
        />
      ) : null}
    </>
  );
}
