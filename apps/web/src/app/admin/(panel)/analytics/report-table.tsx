"use client";

import type { RowData } from "@tanstack/react-table";
import { Chart2 } from "iconsax-reactjs";
import { useMemo, type ReactNode } from "react";

import { DataTable, type DataTableColumn } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { useListState } from "@/hooks/use-list-state";
import { shareOf } from "@/lib/admin/analytics";
import { describeError } from "@/lib/admin/api/errors";
import { toCsv, type CsvValue } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { queryRows, type ListFields } from "@/lib/admin/list";
import { formatPrice } from "@/lib/money";

export type Report<Row> = {
  data?: Row[];
  error?: unknown;
  isLoading: boolean;
  isFetching: boolean;
  refetch: () => unknown;
};

export function SalesBar({ amount, top }: { amount: string; top: number }) {
  return (
    <span className="flex min-w-32 flex-col items-end gap-1">
      <span className="tabular-nums">{formatPrice(amount)}</span>
      <span aria-hidden="true" className="bg-mist-deep block h-1.5 w-full rounded-r-[4px]">
        <span
          className="bg-cobalt block h-full rounded-r-[4px]"
          style={{ width: `${shareOf(amount, top)}%` }}
        />
      </span>
    </span>
  );
}

export function ReportTable<Row extends RowData>({
  report,
  columns,
  fields,
  getRowId,
  sortBy,
  file,
  csv,
  searchPlaceholder,
  note,
  toolbar,
}: {
  report: Report<Row>;
  columns: DataTableColumn<Row>[];
  fields: ListFields<Row>;
  getRowId: (row: Row) => string;
  sortBy: string;
  file: string;
  csv: (rows: readonly Row[]) => CsvValue[][];
  searchPlaceholder: string;
  note: string;
  toolbar?: ReactNode;
}) {
  const list = useListState({ sorting: [{ id: sortBy, desc: true }] });
  const { query, sorting, pagination } = list;
  const { data, error, isLoading, isFetching, refetch } = report;
  const view = useMemo(
    () =>
      queryRows(
        data ?? [],
        { search: query, sort: sorting[0] ?? null, page: pagination.pageIndex, size: pagination.pageSize },
        fields,
      ),
    [data, query, sorting, pagination.pageIndex, pagination.pageSize, fields],
  );

  if (error) return <ErrorState message={describeError(error)} onRetry={() => refetch()} />;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground">{note}</p>
        <ExportButton
          onClick={() => downloadCsv(`${file}.csv`, toCsv(csv(view.matched)))}
          disabled={view.matched.length === 0}
        />
      </div>
      <DataTable
        columns={columns}
        rows={view.rows}
        rowCount={view.matched.length}
        getRowId={getRowId}
        list={{ ...list, pagination: { ...pagination, pageIndex: view.page } }}
        loading={isLoading}
        fetching={isFetching}
        searchPlaceholder={searchPlaceholder}
        toolbar={toolbar}
        empty={
          <EmptyState icon={Chart2} title={query ? "Axtarışa uyğun sətir tapılmadı" : "Bu dövrdə məlumat yoxdur"} />
        }
      />
    </div>
  );
}
