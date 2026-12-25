"use client";

import {
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnHelper,
  type ColumnVisibilityState,
  type RowData,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowLeft2,
  ArrowRight2,
  ArrowSwapVertical,
  ArrowUp,
  RowVertical,
  SearchNormal1,
} from "iconsax-reactjs";
import { useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { ListState } from "@/hooks/use-list-state";
import { formatCount } from "@/lib/admin/format";
import { cn } from "@/lib/utils";

export type DataTableColumnMeta = { label: string; className?: string };

export const dataTableFeatures = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  columnVisibilityFeature,
  columnMeta: {} as DataTableColumnMeta,
});

export type DataTableFeatures = typeof dataTableFeatures;

export type DataTableColumn<Row extends RowData> = ReturnType<
  ColumnHelper<DataTableFeatures, Row>["columns"]
>[number];

export type RowSelection<Row> = {
  selected: ReadonlySet<string>;
  onChange: (selected: ReadonlySet<string>) => void;
  labelOf: (row: Row) => string;
};

const pageSizes = [10, 20, 50, 100];

function SortIcon({ direction }: { direction: false | "asc" | "desc" }) {
  if (direction === "asc") return <ArrowUp className="size-3.5" aria-hidden="true" />;
  if (direction === "desc") return <ArrowDown className="size-3.5" aria-hidden="true" />;
  return <ArrowSwapVertical className="size-3.5 opacity-50" aria-hidden="true" />;
}

export function DataTable<Row extends RowData>({
  columns,
  rows,
  rowCount,
  getRowId,
  list,
  loading,
  fetching,
  searchPlaceholder,
  toolbar,
  rowActions,
  selection,
  empty,
}: {
  columns: DataTableColumn<Row>[];
  rows: Row[];
  rowCount: number;
  getRowId: (row: Row) => string;
  list: ListState;
  loading: boolean;
  fetching?: boolean;
  searchPlaceholder: string;
  toolbar?: ReactNode;
  rowActions?: (row: Row) => ReactNode;
  selection?: RowSelection<Row>;
  empty: ReactNode;
}) {
  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibilityState>({});

  const table = useTable({
    features: dataTableFeatures,
    columns,
    data: rows,
    getRowId,
    rowCount,
    manualPagination: true,
    manualSorting: true,
    enableSortingRemoval: false,
    state: { sorting: list.sorting, pagination: list.pagination, columnVisibility },
    onSortingChange: list.setSorting,
    onPaginationChange: list.setPagination,
    onColumnVisibilityChange: setColumnVisibility,
  });

  const { pageIndex, pageSize } = list.pagination;
  const { setPagination } = list;
  const beyondEnd = !loading && !fetching && rows.length === 0 && rowCount > 0 && pageIndex > 0;

  useEffect(() => {
    if (beyondEnd) setPagination((previous) => ({ ...previous, pageIndex: Math.ceil(rowCount / pageSize) - 1 }));
  }, [beyondEnd, setPagination, rowCount, pageSize]);

  const pageCount = Math.max(1, Math.ceil(rowCount / pageSize));
  const from = rowCount === 0 ? 0 : pageIndex * pageSize + 1;
  const to = Math.min(rowCount, (pageIndex + 1) * pageSize);
  const hideableColumns = table.getAllLeafColumns().filter((column) => column.getCanHide());
  const columnCount = table.getVisibleLeafColumns().length + (rowActions ? 1 : 0) + (selection ? 1 : 0);
  const pageIds = rows.map(getRowId);
  const selectedOnPage = pageIds.filter((id) => selection?.selected.has(id)).length;

  function select(ids: readonly string[], checked: boolean) {
    if (!selection) return;
    const next = new Set(selection.selected);
    for (const id of ids) {
      if (checked) next.add(id);
      else next.delete(id);
    }
    selection.onChange(next);
  }

  function goToPage(next: number) {
    list.setPagination((previous) => ({ ...previous, pageIndex: next }));
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 basis-60">
          <span className="sr-only">{searchPlaceholder}</span>
          <SearchNormal1 className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={list.search}
            onChange={(event) => list.setSearch(event.target.value)}
            placeholder={searchPlaceholder}
            className="pl-9"
          />
        </label>
        {toolbar}
        {hideableColumns.length > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <RowVertical />
                Sütunlar
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {hideableColumns.map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.id}
                  checked={column.getIsVisible()}
                  onCheckedChange={(checked) => column.toggleVisibility(checked)}
                  onSelect={(event) => event.preventDefault()}
                >
                  {column.columnDef.meta?.label ?? column.id}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>

      {!loading && rowCount === 0 ? (
        empty
      ) : (
        <div
          className={cn("relative overflow-x-auto rounded-lg border border-border bg-card", fetching && !loading && "opacity-60")}
          aria-busy={loading || fetching}
        >
          <table className="w-full border-collapse text-left">
            <thead className="border-b-2 border-ink bg-mist">
              {table.getHeaderGroups().map((group) => (
                <tr key={group.id}>
                  {selection ? (
                    <th scope="col" className="w-10 px-3">
                      <Checkbox
                        aria-label="Səhifədəki bütün sətirləri seç"
                        checked={
                          selectedOnPage === 0 ? false : selectedOnPage === pageIds.length ? true : "indeterminate"
                        }
                        onCheckedChange={(checked) => select(pageIds, checked === true)}
                      />
                    </th>
                  ) : null}
                  {group.headers.map((header) => {
                    const meta = header.column.columnDef.meta;
                    const sorted = header.column.getIsSorted();
                    return (
                      <th
                        key={header.id}
                        scope="col"
                        aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}
                        className={cn("h-10 px-3 text-xs font-bold whitespace-nowrap uppercase", meta?.className)}
                      >
                        {header.isPlaceholder ? null : header.column.getCanSort() ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className="-mx-1.5 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-sm px-1.5 uppercase outline-none hover:bg-mist-deep focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <table.FlexRender header={header} />
                            <SortIcon direction={sorted} />
                          </button>
                        ) : (
                          <table.FlexRender header={header} />
                        )}
                      </th>
                    );
                  })}
                  {rowActions ? (
                    <th scope="col" className="w-24 px-3">
                      <span className="sr-only">Əməliyyatlar</span>
                    </th>
                  ) : null}
                </tr>
              ))}
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 6 }, (_, index) => (
                    <tr key={index} className="border-b border-border last:border-0">
                      {Array.from({ length: columnCount }, (_, cell) => (
                        <td key={cell} className="h-12 px-3">
                          <Skeleton className="h-4 w-3/4" />
                        </td>
                      ))}
                    </tr>
                  ))
                : table.getRowModel().rows.map((row) => (
                    <tr key={row.id} className="border-b border-border last:border-0 hover:bg-mist">
                      {selection ? (
                        <td className="px-3">
                          <Checkbox
                            aria-label={`Seç: ${selection.labelOf(row.original)}`}
                            checked={selection.selected.has(row.id)}
                            onCheckedChange={(checked) => select([row.id], checked === true)}
                          />
                        </td>
                      ) : null}
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className={cn("h-12 px-3 py-1.5 align-middle", cell.column.columnDef.meta?.className)}>
                          <table.FlexRender cell={cell} />
                        </td>
                      ))}
                      {rowActions ? <td className="px-3 py-1 text-right whitespace-nowrap">{rowActions(row.original)}</td> : null}
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      )}

      {rowCount > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground tabular-nums" aria-live="polite">
            {formatCount(from)}–{formatCount(to)} / {formatCount(rowCount)}
          </p>
          <div className="flex items-center gap-2">
            <Select
              value={String(pageSize)}
              onValueChange={(value) => list.setPagination({ pageIndex: 0, pageSize: Number(value) })}
            >
              <SelectTrigger size="sm" aria-label="Səhifədəki sətir sayı">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                {pageSizes.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size} sətir
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Əvvəlki səhifə"
              disabled={pageIndex === 0}
              onClick={() => goToPage(pageIndex - 1)}
            >
              <ArrowLeft2 />
            </Button>
            <span className="min-w-14 text-center tabular-nums">
              {pageIndex + 1} / {pageCount}
            </span>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Növbəti səhifə"
              disabled={pageIndex + 1 >= pageCount}
              onClick={() => goToPage(pageIndex + 1)}
            >
              <ArrowRight2 />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
