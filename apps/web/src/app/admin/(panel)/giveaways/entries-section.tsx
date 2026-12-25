"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Cup, People } from "iconsax-reactjs";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { FormSection } from "@/components/admin/form";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useListState } from "@/hooks/use-list-state";
import { useNow } from "@/hooks/use-now";
import { entryCsv, giveawayStatus } from "@/lib/admin/activity";
import type { AdminGiveaway, AdminParticipant } from "@/lib/admin/activity-types";
import { useDrawGiveawayMutation, useGetGiveawayEntriesQuery } from "@/lib/admin/api/activity";
import { describeError, isAdminApiError } from "@/lib/admin/api/errors";
import { toCsv } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { translateServerMessage } from "@/lib/admin/fields";
import { dateStamp, formatCount, formatDateTime } from "@/lib/admin/format";
import { queryRows } from "@/lib/admin/list";

import { DrawRecord } from "./draw-record";

const column = createColumnHelper<DataTableFeatures, AdminParticipant>();

const personColumns: DataTableColumn<AdminParticipant>[] = column.columns([
  column.accessor((row) => row.name ?? "", {
    id: "name",
    header: "Ad",
    meta: { label: "Ad" },
    cell: ({ row }) => row.original.name ?? <span className="text-muted-foreground">Yazılmayıb</span>,
  }),
  column.accessor("phone", {
    header: "Telefon",
    meta: { label: "Telefon", className: "tabular-nums whitespace-nowrap" },
  }),
]);

const answerColumns: DataTableColumn<AdminParticipant>[] = column.columns([
  column.accessor("answer", {
    header: "Cavab",
    meta: { label: "Cavab" },
    cell: ({ row }) => <span className="block min-w-60 break-words whitespace-pre-line">{row.original.answer}</span>,
  }),
]);

const resultColumns: DataTableColumn<AdminParticipant>[] = column.columns([
  column.accessor("createdAt", {
    header: "Vaxt",
    meta: { label: "Vaxt", className: "tabular-nums whitespace-nowrap" },
    cell: ({ row }) => formatDateTime(row.original.createdAt),
  }),
  column.accessor((row) => (row.won ? 0 : 1), {
    id: "won",
    header: "Nəticə",
    meta: { label: "Nəticə" },
    cell: ({ row }) => (row.original.won ? <Badge variant="success">Qalib</Badge> : null),
  }),
]);

const columnsOf = {
  GIVEAWAY: [...personColumns, ...resultColumns],
  CONTEST: [...personColumns, ...answerColumns, ...resultColumns],
};

const resultOptions = [
  { value: "won", label: "Qaliblər" },
  { value: "lost", label: "Qalib olmayanlar" },
] as const;

const noRows: AdminParticipant[] = [];

function describeDrawError(error: unknown): string {
  if (!isAdminApiError(error) || (error.status !== 409 && error.status !== 400)) return describeError(error);
  const [reason = error.message] = Object.values(error.fields);
  return translateServerMessage(reason);
}

export function EntriesSection({ giveaway }: { giveaway: AdminGiveaway }) {
  const list = useListState({ sorting: [{ id: "createdAt", desc: false }] });
  const now = useNow();
  const [result, setResult] = useState<"won" | "lost" | "">("");
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [confirming, setConfirming] = useState(false);
  const [drawGiveaway] = useDrawGiveawayMutation();
  const { data, error, isLoading, isFetching, refetch } = useGetGiveawayEntriesQuery(giveaway.id, {
    refetchOnMountOrArgChange: true,
  });
  const entries = data?.entries ?? noRows;
  const draw = data?.draw ?? null;
  const contest = giveaway.kind === "CONTEST";
  const ready = !draw && entries.length > 0 && giveawayStatus(giveaway, now).id === "closed";
  const tooMany = chosen.size > giveaway.winnerCount;
  const { query, sorting, pagination } = list;
  const view = useMemo(
    () =>
      queryRows(
        result ? entries.filter((row) => row.won === (result === "won")) : entries,
        { search: query, sort: sorting[0] ?? null, page: pagination.pageIndex, size: pagination.pageSize },
        {
          search: (row) => [row.name ?? "", row.phone, row.answer],
          sort: {
            name: (row) => row.name ?? "",
            phone: (row) => row.phone,
            answer: (row) => row.answer,
            createdAt: (row) => row.createdAt,
            won: (row) => (row.won ? 0 : 1),
          },
        },
      ),
    [entries, result, query, sorting, pagination.pageIndex, pagination.pageSize],
  );

  async function confirmDraw() {
    try {
      await drawGiveaway({ id: giveaway.id, entryIds: contest ? [...chosen] : [] }).unwrap();
    } catch (failure) {
      return describeDrawError(failure);
    }
    setChosen(new Set());
    toast.success("Qaliblər seçildi.");
    return null;
  }

  return (
    <FormSection title="İştirakçılar">
      {draw ? <DrawRecord draw={draw} /> : null}
      {ready ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-mist p-4">
          <p className="min-w-0 flex-1 basis-60">
            {contest
              ? `Qalibləri cədvəldə işarələyin. Seçilib: ${chosen.size} / ${giveaway.winnerCount}`
              : `İştirak bağlanıb. İştirakçı sayı: ${formatCount(entries.length)}. Təsadüfi seçiləcək qalib sayı: ${Math.min(entries.length, giveaway.winnerCount)}.`}
          </p>
          <Button onClick={() => setConfirming(true)} disabled={contest && (chosen.size === 0 || tooMany)}>
            <Cup />
            {contest ? "Qalibləri təsdiqlə" : "Qalibləri seç"}
          </Button>
        </div>
      ) : null}
      {error ? (
        <ErrorState message={describeError(error)} onRetry={() => refetch()} />
      ) : (
        <DataTable
          columns={columnsOf[giveaway.kind]}
          rows={view.rows}
          rowCount={view.matched.length}
          getRowId={(row) => row.id}
          list={{ ...list, pagination: { ...pagination, pageIndex: view.page } }}
          loading={isLoading}
          fetching={isFetching}
          searchPlaceholder={contest ? "Ad, telefon və ya cavab üzrə axtar" : "Ad və ya telefon üzrə axtar"}
          selection={
            contest && ready
              ? { selected: chosen, onChange: setChosen, labelOf: (row) => row.name ?? row.phone }
              : undefined
          }
          toolbar={
            <>
              {draw ? (
                <FilterSelect
                  label="Nəticə"
                  allLabel="Bütün iştirakçılar"
                  value={result}
                  options={resultOptions}
                  onChange={(value) => {
                    setResult(value);
                    list.resetPage();
                  }}
                />
              ) : null}
              <ExportButton
                onClick={() => downloadCsv(`${giveaway.slug}-${dateStamp()}.csv`, toCsv(entryCsv(view.matched)))}
                disabled={view.matched.length === 0}
              />
            </>
          }
          empty={
            <EmptyState
              icon={People}
              title={entries.length === 0 ? "Hələ iştirakçı yoxdur" : "Seçimə uyğun iştirakçı tapılmadı"}
            />
          }
        />
      )}
      {confirming ? (
        <ConfirmDialog
          title={contest ? "Seçilmiş qaliblər təsdiqlənsin?" : "Qaliblər indi seçilsin?"}
          description="Nəticə yadda saxlanılır və bir daha dəyişdirilmir."
          confirmLabel={contest ? "Təsdiqlə" : "Seç"}
          onClose={() => setConfirming(false)}
          onConfirm={confirmDraw}
        />
      ) : null}
    </FormSection>
  );
}
