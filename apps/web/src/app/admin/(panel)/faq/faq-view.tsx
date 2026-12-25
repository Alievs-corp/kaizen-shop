"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Add, Edit2, MessageQuestion, Trash } from "iconsax-reactjs";
import Link from "next/link";
import { useMemo, useState } from "react";

import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { VisibilityBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { useListState } from "@/hooks/use-list-state";
import { describeError } from "@/lib/admin/api/errors";
import { useGetFaqQuery } from "@/lib/admin/api/faq";
import { toCsv } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { faqCsv, type AdminFaqEntry } from "@/lib/admin/faq";
import { dateStamp, formatDateTime } from "@/lib/admin/format";
import { queryRows, visibilityOptions, type Visibility } from "@/lib/admin/list";

import { DeleteFaqDialog } from "./delete-faq-dialog";

const column = createColumnHelper<DataTableFeatures, AdminFaqEntry>();

const columns: DataTableColumn<AdminFaqEntry>[] = column.columns([
  column.accessor((row) => row.question.az, {
    id: "question",
    header: "Sual",
    meta: { label: "Sual" },
    enableHiding: false,
    cell: ({ row }) => (
      <Link
        href={`/admin/faq/${row.original.id}`}
        className="line-clamp-2 min-w-48 font-bold underline-offset-4 hover:underline"
      >
        {row.original.question.az}
      </Link>
    ),
  }),
  column.accessor((row) => row.answer.az, {
    id: "answer",
    header: "Cavab",
    meta: { label: "Cavab", className: "max-lg:hidden" },
    enableSorting: false,
    cell: ({ row }) => <span className="line-clamp-2">{row.original.answer.az}</span>,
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
  column.accessor("updatedAt", {
    header: "Dəyişib",
    meta: { label: "Dəyişib", className: "whitespace-nowrap max-xl:hidden" },
    cell: ({ row }) => formatDateTime(row.original.updatedAt),
  }),
]);

const noEntries: AdminFaqEntry[] = [];

export function FaqView() {
  const list = useListState({ sorting: [{ id: "sortOrder", desc: false }] });
  const [visibility, setVisibility] = useState<Visibility | "">("");
  const [deleting, setDeleting] = useState<AdminFaqEntry | null>(null);
  const { data = noEntries, error, isLoading, isFetching, refetch } = useGetFaqQuery();
  const { query, sorting, pagination } = list;

  const view = useMemo(
    () =>
      queryRows(
        visibility ? data.filter((row) => row.active === (visibility === "active")) : data,
        { search: query, sort: sorting[0] ?? null, page: pagination.pageIndex, size: pagination.pageSize },
        {
          search: (row) =>
            [row.question, row.answer].flatMap((text) => [text.az, text.ru ?? "", text.en ?? ""]).concat(row.keywords),
          sort: {
            question: (row) => row.question.az,
            sortOrder: (row) => row.sortOrder,
            active: (row) => (row.active ? 0 : 1),
            updatedAt: (row) => row.updatedAt,
          },
        },
      ),
    [data, visibility, query, sorting, pagination.pageIndex, pagination.pageSize],
  );

  return (
    <>
      <PageHeader
        title="Suallar"
        description="Dəstək səhifəsindəki suallar. Saytdakı köməkçi cavabları buradan götürür."
        actions={
          <>
            <ExportButton
              onClick={() => downloadCsv(`suallar-${dateStamp()}.csv`, toCsv(faqCsv(view.matched)))}
              disabled={view.matched.length === 0}
            />
            <Button asChild>
              <Link href="/admin/faq/new">
                <Add />
                Yeni sual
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
          rows={view.rows}
          rowCount={view.matched.length}
          getRowId={(row) => row.id}
          list={{ ...list, pagination: { ...pagination, pageIndex: view.page } }}
          loading={isLoading}
          fetching={isFetching}
          searchPlaceholder="Sual, cavab və ya açar söz üzrə axtar"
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
          rowActions={(row) => (
            <>
              <Button asChild variant="ghost" size="icon-sm">
                <Link href={`/admin/faq/${row.id}`} aria-label={`Redaktə et: ${row.question.az}`}>
                  <Edit2 />
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-destructive"
                aria-label={`Sil: ${row.question.az}`}
                onClick={() => setDeleting(row)}
              >
                <Trash />
              </Button>
            </>
          )}
          empty={
            <EmptyState
              icon={MessageQuestion}
              title={data.length === 0 ? "Hələ sual yoxdur" : "Seçimə uyğun sual tapılmadı"}
            >
              {data.length === 0
                ? "Sual əlavə olunana qədər köməkçi yalnız məhsul, filial və əlaqə barədə cavab verə bilir."
                : "Axtarışı və ya filtri dəyişin."}
            </EmptyState>
          }
        />
      )}
      {deleting ? <DeleteFaqDialog entry={deleting} onClose={() => setDeleting(null)} /> : null}
    </>
  );
}
