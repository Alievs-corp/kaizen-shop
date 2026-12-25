"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { BagTick2, CloseCircle, ExportSquare, Heart, TickCircle } from "iconsax-reactjs";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { ProductRequestStatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { useListState } from "@/hooks/use-list-state";
import { describeError } from "@/lib/admin/api/errors";
import { productRequestsApi, useGetProductRequestsQuery } from "@/lib/admin/api/product-requests";
import { toCsv } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { dateStamp, formatCount, formatDateTime } from "@/lib/admin/format";
import {
  productRequestCsv,
  productRequestStatuses,
  productRequestStatusLabels,
} from "@/lib/admin/product-requests";
import { collectPages } from "@/lib/admin/products";
import { useAppDispatch } from "@/lib/admin/store";
import type { AdminProductRequest } from "@/lib/admin/types";
import type { ProductRequestStatus } from "@/lib/api/types";
import { linkHost } from "@/lib/wishlist";

import { FulfilDialog } from "./fulfil-dialog";
import { RequestStatusDialog } from "./request-status-dialog";

const exportPageSize = 100;

const column = createColumnHelper<DataTableFeatures, AdminProductRequest>();

const columns: DataTableColumn<AdminProductRequest>[] = column.columns([
  column.accessor("name", {
    header: "İstənən məhsul",
    meta: { label: "İstənən məhsul" },
    enableHiding: false,
    cell: ({ row }) => (
      <span className="flex min-w-48 flex-col">
        <span className="font-bold break-words">{row.original.name}</span>
        {row.original.link ? (
          <a
            href={row.original.link}
            target="_blank"
            rel="nofollow noopener noreferrer"
            className="inline-flex w-fit items-center gap-1 text-xs text-muted-foreground underline-offset-4 hover:underline"
          >
            {linkHost(row.original.link)}
            <ExportSquare className="size-3" aria-label="yeni pəncərədə" />
          </a>
        ) : null}
        {row.original.product ? (
          <Link
            href={`/admin/products/${row.original.product.id}`}
            className="w-fit text-xs text-cobalt underline-offset-4 hover:underline"
          >
            {row.original.product.name}
          </Link>
        ) : null}
      </span>
    ),
  }),
  column.accessor("voteCount", {
    header: "Səslər",
    meta: { label: "Səslər", className: "whitespace-nowrap tabular-nums" },
    cell: ({ row }) => <span className="font-bold">{formatCount(row.original.voteCount)}</span>,
  }),
  column.accessor("status", {
    header: "Status",
    meta: { label: "Status" },
    cell: ({ row }) => <ProductRequestStatusBadge status={row.original.status} />,
  }),
  column.accessor("authorName", {
    header: "Müəllif",
    meta: { label: "Müəllif", className: "max-xl:hidden" },
    enableSorting: false,
    cell: ({ row }) => row.original.authorName || "—",
  }),
  column.accessor("createdAt", {
    header: "Göndərilib",
    meta: { label: "Göndərilib", className: "whitespace-nowrap max-lg:hidden" },
    cell: ({ row }) => formatDateTime(row.original.createdAt),
  }),
]);

const statusOptions = productRequestStatuses.map((value) => ({ value, label: productRequestStatusLabels[value] }));

const noRequests: AdminProductRequest[] = [];

type Decision = { request: AdminProductRequest; status: "APPROVED" | "REJECTED" | "FULFILLED" };

export function RequestsView() {
  const dispatch = useAppDispatch();
  const list = useListState({ sorting: [{ id: "voteCount", desc: true }] });
  const [status, setStatus] = useState<ProductRequestStatus | "">("");
  const [exporting, setExporting] = useState(false);
  const [decision, setDecision] = useState<Decision | null>(null);
  const filter = { q: list.query, status, sort: list.sorting[0] ?? null };
  const { data, error, isLoading, isFetching, refetch } = useGetProductRequestsQuery({
    ...filter,
    page: list.pagination.pageIndex,
    size: list.pagination.pageSize,
  });

  async function exportCsv() {
    setExporting(true);
    try {
      const rows = await collectPages((page) =>
        dispatch(
          productRequestsApi.endpoints.getProductRequests.initiate(
            { ...filter, page, size: exportPageSize },
            { subscribe: false, forceRefetch: true },
          ),
        ).unwrap(),
      );
      downloadCsv(`istekler-${dateStamp()}.csv`, toCsv(productRequestCsv(rows)));
    } catch (failure) {
      toast.error(describeError(failure));
    } finally {
      setExporting(false);
    }
  }

  const filtered = Boolean(filter.q || status);
  const close = () => setDecision(null);

  return (
    <>
      <PageHeader
        title="İstək siyahısı"
        description="Müştərilərin ən çox istədiyi məhsullar. Yeni istəklər siz təsdiqləyəndən sonra saytda görünür."
        actions={<ExportButton onClick={exportCsv} pending={exporting} disabled={!data?.totalElements} />}
      />
      {error ? (
        <ErrorState message={describeError(error)} onRetry={() => refetch()} />
      ) : (
        <DataTable
          columns={columns}
          rows={data?.content ?? noRequests}
          rowCount={data?.totalElements ?? 0}
          getRowId={(row) => row.id}
          list={list}
          loading={isLoading}
          fetching={isFetching}
          searchPlaceholder="İstək axtar"
          rowActions={(row) =>
            row.status === "FULFILLED" ? null : (
              <>
                {row.status !== "APPROVED" ? (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Siyahıya əlavə et"
                    aria-label={`Siyahıya əlavə et: ${row.name}`}
                    onClick={() => setDecision({ request: row, status: "APPROVED" })}
                  >
                    <TickCircle />
                  </Button>
                ) : null}
                {row.status !== "REJECTED" ? (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Rədd et"
                    aria-label={`Rədd et: ${row.name}`}
                    onClick={() => setDecision({ request: row, status: "REJECTED" })}
                  >
                    <CloseCircle />
                  </Button>
                ) : null}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  title="Satışdadır"
                  aria-label={`Satışdadır: ${row.name}`}
                  onClick={() => setDecision({ request: row, status: "FULFILLED" })}
                >
                  <BagTick2 />
                </Button>
              </>
            )
          }
          toolbar={
            <FilterSelect
              label="Status"
              allLabel="Bütün statuslar"
              value={status}
              options={statusOptions}
              onChange={(value) => {
                setStatus(value);
                list.resetPage();
              }}
              className="sm:w-44"
            />
          }
          empty={
            <EmptyState icon={Heart} title={filtered ? "Seçimə uyğun istək tapılmadı" : "Hələ istək yoxdur"}>
              {filtered ? "Axtarışı və ya filtri dəyişin." : null}
            </EmptyState>
          }
        />
      )}
      {decision?.status === "FULFILLED" ? <FulfilDialog request={decision.request} onClose={close} /> : null}
      {decision && decision.status !== "FULFILLED" ? (
        <RequestStatusDialog request={decision.request} status={decision.status} onClose={close} />
      ) : null}
    </>
  );
}
