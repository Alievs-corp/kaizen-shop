"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Add, Category2, Edit2, Trash } from "iconsax-reactjs";
import Link from "next/link";
import { useMemo, useState } from "react";

import { AccentSwatch } from "@/components/admin/accent";
import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { VisibilityBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { useListState } from "@/hooks/use-list-state";
import { useGetCategoriesQuery } from "@/lib/admin/api/categories";
import { describeError } from "@/lib/admin/api/errors";
import { categoryCsv } from "@/lib/admin/categories";
import { toCsv } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { dateStamp, formatCount } from "@/lib/admin/format";
import { queryRows } from "@/lib/admin/list";
import type { AdminCategory } from "@/lib/admin/types";

import { DeleteCategoryDialog } from "./delete-category-dialog";

type Visibility = "active" | "hidden";

const visibilityOptions: { value: Visibility; label: string }[] = [
  { value: "active", label: "Aktiv" },
  { value: "hidden", label: "Gizli" },
];

const column = createColumnHelper<DataTableFeatures, AdminCategory>();

const noCategories: AdminCategory[] = [];

export function CategoriesView() {
  const list = useListState({ sorting: [{ id: "sortOrder", desc: false }] });
  const [visibility, setVisibility] = useState<Visibility | "">("");
  const [deleting, setDeleting] = useState<AdminCategory | null>(null);
  const { data: categories = noCategories, error, isLoading, isFetching, refetch } = useGetCategoriesQuery();
  const { query, sorting, pagination } = list;

  const names = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name.az])),
    [categories],
  );

  const view = useMemo(() => {
    const visible = visibility
      ? categories.filter((category) => category.active === (visibility === "active"))
      : categories;
    return queryRows(
      visible,
      { search: query, sort: sorting[0] ?? null, page: pagination.pageIndex, size: pagination.pageSize },
      {
        search: (row) => [row.name.az, row.name.ru ?? "", row.name.en ?? "", row.slug],
        sort: {
          name: (row) => row.name.az,
          slug: (row) => row.slug,
          parent: (row) => names.get(row.parentId ?? "") ?? "",
          productCount: (row) => row.productCount,
          sortOrder: (row) => row.sortOrder,
          active: (row) => (row.active ? 0 : 1),
        },
      },
    );
  }, [categories, names, visibility, query, sorting, pagination.pageIndex, pagination.pageSize]);

  const columns = useMemo<DataTableColumn<AdminCategory>[]>(
    () =>
      column.columns([
        column.accessor((row) => row.name.az, {
          id: "name",
          header: "Ad",
          meta: { label: "Ad" },
          enableHiding: false,
          cell: ({ row }) => (
            <Link
              href={`/admin/categories/${row.original.id}`}
              className="flex items-center gap-2 font-bold underline-offset-4 hover:underline"
            >
              <AccentSwatch accent={row.original.accent} />
              {row.original.name.az}
            </Link>
          ),
        }),
        column.accessor("slug", {
          header: "Slug",
          meta: { label: "Slug", className: "max-lg:hidden" },
          cell: ({ row }) => <span className="text-muted-foreground">{row.original.slug}</span>,
        }),
        column.accessor((row) => names.get(row.parentId ?? "") ?? "", {
          id: "parent",
          header: "Üst kateqoriya",
          meta: { label: "Üst kateqoriya" },
          cell: ({ row }) => names.get(row.original.parentId ?? "") ?? "—",
        }),
        column.accessor("productCount", {
          header: "Məhsul",
          meta: { label: "Məhsul sayı", className: "text-right tabular-nums" },
          cell: ({ row }) => formatCount(row.original.productCount),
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
      ]),
    [names],
  );

  function exportCsv() {
    downloadCsv(`kateqoriyalar-${dateStamp()}.csv`, toCsv(categoryCsv(view.matched, categories)));
  }

  return (
    <>
      <PageHeader
        title="Kateqoriyalar"
        description="Kataloqun bölmələri. Aktiv kateqoriyalar saytda görünür."
        actions={
          <>
            <ExportButton onClick={exportCsv} disabled={view.matched.length === 0} />
            <Button asChild>
              <Link href="/admin/categories/new">
                <Add />
                Yeni kateqoriya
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
          searchPlaceholder="Ad və ya slug üzrə axtar"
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
                <Link href={`/admin/categories/${row.id}`} aria-label={`Redaktə et: ${row.name.az}`}>
                  <Edit2 />
                </Link>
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
          )}
          empty={
            <EmptyState
              icon={Category2}
              title={categories.length === 0 ? "Hələ kateqoriya yoxdur" : "Seçimə uyğun kateqoriya tapılmadı"}
            >
              {categories.length === 0 ? "İlk kateqoriyanı yaradın." : "Axtarışı və ya filtri dəyişin."}
            </EmptyState>
          }
        />
      )}
      {deleting ? (
        <DeleteCategoryDialog category={deleting} categories={categories} onClose={() => setDeleting(null)} />
      ) : null}
    </>
  );
}
