"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Eye, Gallery, Star1 } from "iconsax-reactjs";
import { useState } from "react";
import { toast } from "sonner";

import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { ReviewStatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { useListState } from "@/hooks/use-list-state";
import { describeError } from "@/lib/admin/api/errors";
import { reviewsApi, useGetReviewsQuery } from "@/lib/admin/api/reviews";
import { toCsv } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { dateStamp, formatDateTime } from "@/lib/admin/format";
import { collectPages } from "@/lib/admin/products";
import {
  reviewCsv,
  reviewStatuses,
  reviewStatusLabels,
  reviewSubject,
  reviewTargetLabels,
  reviewTargets,
} from "@/lib/admin/reviews";
import { useAppDispatch } from "@/lib/admin/store";
import type { AdminReview, ReviewTarget } from "@/lib/admin/types";
import type { ReviewStatus } from "@/lib/api/types";
import { ratings } from "@/lib/reviews";

import { Rating } from "./rating";
import { ReviewSheet } from "./review-sheet";

const exportPageSize = 100;

const column = createColumnHelper<DataTableFeatures, AdminReview>();

const columns: DataTableColumn<AdminReview>[] = column.columns([
  column.accessor("text", {
    header: "Rəy",
    meta: { label: "Rəy", className: "w-full" },
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <span className="flex min-w-56 flex-col py-1">
        <span className="line-clamp-1 font-bold">{reviewSubject(row.original)}</span>
        <span className="line-clamp-2 break-words text-muted-foreground">{row.original.text || "Mətn yoxdur"}</span>
        {row.original.photos.length > 0 ? (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Gallery className="size-3.5" aria-hidden="true" />
            Şəkil: {row.original.photos.length}
          </span>
        ) : null}
      </span>
    ),
  }),
  column.accessor("rating", {
    header: "Qiymət",
    meta: { label: "Qiymət" },
    cell: ({ row }) => <Rating value={row.original.rating} />,
  }),
  column.accessor("authorName", {
    header: "Müəllif",
    meta: { label: "Müəllif", className: "whitespace-nowrap max-xl:hidden" },
    enableSorting: false,
    cell: ({ row }) => row.original.authorName || "—",
  }),
  column.accessor("status", {
    header: "Status",
    meta: { label: "Status" },
    cell: ({ row }) => <ReviewStatusBadge status={row.original.status} />,
  }),
  column.accessor((row) => (row.reply ? "Var" : "Yoxdur"), {
    id: "reply",
    header: "Cavab",
    meta: { label: "Cavab", className: "max-lg:hidden" },
    enableSorting: false,
  }),
  column.accessor("createdAt", {
    header: "Göndərilib",
    meta: { label: "Göndərilib", className: "whitespace-nowrap max-lg:hidden" },
    cell: ({ row }) => formatDateTime(row.original.createdAt),
  }),
]);

const statusOptions = reviewStatuses.map((value) => ({ value, label: reviewStatusLabels[value] }));

const targetOptions = reviewTargets.map((value) => ({ value, label: reviewTargetLabels[value] }));

const ratingOptions = ratings.map((value) => ({ value: String(value), label: `${value} ulduz` })).reverse();

const noReviews: AdminReview[] = [];

export function ReviewsView() {
  const dispatch = useAppDispatch();
  const list = useListState({ sorting: [{ id: "createdAt", desc: false }] });
  const [status, setStatus] = useState<ReviewStatus | "">("PENDING");
  const [target, setTarget] = useState<ReviewTarget | "">("");
  const [rating, setRating] = useState("");
  const [exporting, setExporting] = useState(false);
  const [opened, setOpened] = useState<AdminReview | null>(null);
  const filter = { q: list.query, status, target, rating, sort: list.sorting[0] ?? null };
  const { data, error, isLoading, isFetching, refetch } = useGetReviewsQuery({
    ...filter,
    page: list.pagination.pageIndex,
    size: list.pagination.pageSize,
  });

  async function exportCsv() {
    setExporting(true);
    try {
      const rows = await collectPages((page) =>
        dispatch(
          reviewsApi.endpoints.getReviews.initiate(
            { ...filter, page, size: exportPageSize },
            { subscribe: false, forceRefetch: true },
          ),
        ).unwrap(),
      );
      downloadCsv(`reyler-${dateStamp()}.csv`, toCsv(reviewCsv(rows)));
    } catch (failure) {
      toast.error(describeError(failure));
    } finally {
      setExporting(false);
    }
  }

  const queueOnly = status === "PENDING" && !filter.q && !target && !rating;
  const filtered = Boolean(filter.q || status || target || rating);
  const emptyTitle = queueOnly
    ? "Yoxlanılacaq rəy yoxdur"
    : filtered
      ? "Seçimə uyğun rəy tapılmadı"
      : "Hələ rəy yoxdur";

  return (
    <>
      <PageHeader
        title="Rəylər"
        description="Rəy yalnız dərc olunandan sonra saytda görünür və məhsulun reytinqinə daxil olur."
        actions={<ExportButton onClick={exportCsv} pending={exporting} disabled={!data?.totalElements} />}
      />
      {error ? (
        <ErrorState message={describeError(error)} onRetry={() => refetch()} />
      ) : (
        <DataTable
          columns={columns}
          rows={data?.content ?? noReviews}
          rowCount={data?.totalElements ?? 0}
          getRowId={(row) => row.id}
          list={list}
          loading={isLoading}
          fetching={isFetching}
          searchPlaceholder="Rəyin mətnində axtar"
          rowActions={(row) => (
            <Button
              variant="outline"
              size="sm"
              aria-label={`Rəyə bax: ${reviewSubject(row)}`}
              onClick={() => setOpened(row)}
            >
              <Eye />
              Bax
            </Button>
          )}
          toolbar={
            <>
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
              <FilterSelect
                label="Nə haqqında"
                allLabel="Məhsul və mağaza"
                value={target}
                options={targetOptions}
                onChange={(value) => {
                  setTarget(value);
                  list.resetPage();
                }}
                className="sm:w-44"
              />
              <FilterSelect
                label="Qiymət"
                allLabel="Bütün qiymətlər"
                value={rating}
                options={ratingOptions}
                onChange={(value) => {
                  setRating(value);
                  list.resetPage();
                }}
                className="sm:w-40"
              />
            </>
          }
          empty={
            <EmptyState icon={Star1} title={emptyTitle}>
              {queueOnly
                ? "Əvvəlki rəyləri görmək üçün statusu dəyişin."
                : filtered
                  ? "Axtarışı və ya filtrləri dəyişin."
                  : null}
            </EmptyState>
          }
        />
      )}
      {opened ? <ReviewSheet key={opened.id} review={opened} onClose={() => setOpened(null)} /> : null}
    </>
  );
}
