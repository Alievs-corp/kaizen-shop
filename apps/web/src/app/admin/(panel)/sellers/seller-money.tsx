"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { WalletMoney } from "iconsax-reactjs";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { FilterSelect } from "@/components/admin/filter-select";
import { FormAlert, FormSection, TextField, useZodForm } from "@/components/admin/form";
import { SellerError } from "@/components/admin/seller-error";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCsvExport } from "@/hooks/use-csv-export";
import { useListState } from "@/hooks/use-list-state";
import { fieldOf } from "@/lib/admin/activity";
import { lastDays, periodProblem } from "@/lib/admin/analytics";
import { describeError } from "@/lib/admin/api/errors";
import {
  sellerMoneyApi,
  useCancelSellerPayoutMutation,
  useGetSellerAccountQuery,
  useGetSellerEntriesQuery,
  useGetSellerStatisticsQuery,
  usePayOutSellerMutation,
} from "@/lib/admin/api/seller-money";
import { dateStamp, formatCount, formatDateTime } from "@/lib/admin/format";
import type { ListFields } from "@/lib/admin/list";
import { describeRefusal, saveConflict, showSaveError } from "@/lib/admin/save-errors";
import { describeSellerError } from "@/lib/admin/seller-area";
import {
  entryKindLabels,
  entryKindOptions,
  maxPayoutNote,
  payoutFormSchema,
  payoutPayload,
  productSalesCsv,
  sellerEntryCsv,
  type ProductSales,
  type SellerAccount,
  type SellerEntry,
  type SellerEntryKind,
} from "@/lib/admin/seller-money";
import { useAppDispatch } from "@/lib/admin/store";
import { comparePrices, formatPrice, qepikOf } from "@/lib/money";
import { cn } from "@/lib/utils";

import { PeriodPicker } from "../analytics/period-picker";
import { ReportTable } from "../analytics/report-table";

type Tile = readonly [label: string, value: string, hint: string];

const numeric = "text-right tabular-nums whitespace-nowrap";

function Tiles({ tiles }: { tiles: readonly Tile[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map(([label, value, hint]) => (
        <div key={label} className="border-border bg-card flex min-w-0 flex-col gap-1 rounded-lg border p-4">
          <dt className="text-muted-foreground font-bold">{label}</dt>
          <dd className="text-xl font-bold break-words md:text-2xl">{value}</dd>
          <dd className="text-muted-foreground text-xs">{hint}</dd>
        </div>
      ))}
    </dl>
  );
}

function accountTiles(account: SellerAccount): Tile[] {
  return [
    ["Ödənilə bilər", formatPrice(account.available), "Geri qaytarma müddəti bitmiş satışlar"],
    ["Gözləyir", formatPrice(account.pending), "Sifariş tamamlananda və ödənişdən 30 gün keçəndə açılır"],
    ["Ödənilib", formatPrice(account.paidOut), "Satıcıya köçürülmüş pul"],
    ["Komissiya", formatPrice(account.commission), `${formatPrice(account.goods)} satışdan Kaizen-ə qalan hissə`],
  ];
}

const emptyPayout = { amount: "", note: "" };

function PayoutForm({ sellerId, available }: { sellerId: string; available: string }) {
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [formError, setFormError] = useState<string | null>(null);
  const [payOut] = usePayOutSellerMutation();
  const form = useZodForm(payoutFormSchema, { defaultValues: emptyPayout });
  const { isSubmitting } = form.formState;
  const nothing = comparePrices(available, "0") <= 0;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const account = await payOut({ sellerId, body: payoutPayload(values, requestId) }).unwrap();
      form.reset(emptyPayout);
      setRequestId(crypto.randomUUID());
      toast.success(`Ödəniş yazıldı. Qalıq: ${formatPrice(account.available)}.`);
    } catch (error) {
      if (saveConflict(error, "This request was already used for another payout") === "written") {
        setRequestId(crypto.randomUUID());
        setFormError("Əvvəlki göndəriş artıq yazılıb. Aşağıdakı hərəkətlərə baxın və yalnız lazım olsa yenidən göndərin.");
        return;
      }
      setFormError(showSaveError(error, form.setError, fieldOf(values)));
    }
  });

  return (
    <FormSection title="Ödənişi qeyd et">
      <p className="text-muted-foreground">
        Sistem pul göndərmir. Əvvəl bankdan köçürün, sonra məbləği burada yazın.
      </p>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormAlert message={formError} />
        <fieldset disabled={nothing} className="grid min-w-0 items-start gap-4 sm:grid-cols-[1fr_2fr]">
          <TextField
            control={form.control}
            name="amount"
            label="Məbləğ (₼)"
            hint={nothing ? "Hazırda ödəniləcək pul yoxdur." : `Ən çoxu ${formatPrice(available)}`}
            required
            inputMode="decimal"
            autoComplete="off"
          />
          <TextField
            control={form.control}
            name="note"
            label="Köçürmə barədə qeyd"
            hint="Məsələn, köçürmənin nömrəsi. Satıcı da görür."
            required
            maxLength={maxPayoutNote}
            autoComplete="off"
          />
        </fieldset>
        <Button type="submit" className="self-start" disabled={isSubmitting || nothing}>
          {isSubmitting ? "Yazılır" : "Ödənişi yaz"}
        </Button>
      </form>
    </FormSection>
  );
}

const entryColumn = createColumnHelper<DataTableFeatures, SellerEntry>();

const entryColumns: DataTableColumn<SellerEntry>[] = entryColumn.columns([
  entryColumn.accessor("kind", {
    header: "Hərəkət",
    meta: { label: "Hərəkət" },
    enableHiding: false,
    enableSorting: false,
    cell: ({ row: { original } }) => (
      <span className="flex min-w-28 flex-col items-start gap-1 py-1">
        <span className="font-bold">{entryKindLabels[original.kind]}</span>
        {original.orderNumber === null ? null : <span className="tabular-nums">{`Sifariş №${original.orderNumber}`}</span>}
        {original.note ? <span className="text-muted-foreground break-words">{original.note}</span> : null}
        {original.cancelled ? <Badge variant="danger">Ləğv edilib</Badge> : null}
      </span>
    ),
  }),
  entryColumn.accessor("goods", {
    header: "Məhsullar",
    meta: { label: "Məhsulların dəyəri", className: `${numeric} max-md:hidden` },
    enableSorting: false,
    cell: ({ row }) => (row.original.orderNumber === null ? "" : formatPrice(row.original.goods)),
  }),
  entryColumn.accessor("commission", {
    header: "Komissiya",
    meta: { label: "Komissiya", className: `${numeric} max-md:hidden` },
    enableSorting: false,
    cell: ({ row }) => (row.original.orderNumber === null ? "" : formatPrice(row.original.commission)),
  }),
  entryColumn.accessor("amount", {
    header: "Məbləğ",
    meta: { label: "Məbləğ", className: `${numeric} font-bold` },
    enableHiding: false,
    cell: ({ row: { original } }) => (
      <span className={cn(original.amount.startsWith("-") && "text-destructive")}>{formatPrice(original.amount)}</span>
    ),
  }),
  entryColumn.accessor("createdAt", {
    header: "Tarix",
    meta: { label: "Tarix", className: "whitespace-nowrap tabular-nums max-sm:hidden" },
    cell: ({ row }) => formatDateTime(row.original.createdAt),
  }),
]);

const noEntries: SellerEntry[] = [];

function Entries({ sellerId }: { sellerId: string | null }) {
  const dispatch = useAppDispatch();
  const list = useListState({ sorting: [{ id: "createdAt", desc: true }] });
  const [kind, setKind] = useState<SellerEntryKind | "">("");
  const [cancelling, setCancelling] = useState<SellerEntry | null>(null);
  const [cancelPayout] = useCancelSellerPayoutMutation();
  const filter = { sellerId, q: list.query, kind, sort: list.sorting[0] ?? null };
  const { data, error, isLoading, isFetching, refetch } = useGetSellerEntriesQuery(
    { ...filter, page: list.pagination.pageIndex, size: list.pagination.pageSize },
    { refetchOnMountOrArgChange: true },
  );
  const { exporting, exportCsv } = useCsvExport(
    "hesablasma",
    (page, size) =>
      dispatch(
        sellerMoneyApi.endpoints.getSellerEntries.initiate(
          { ...filter, page, size },
          { subscribe: false, forceRefetch: true },
        ),
      ).unwrap(),
    sellerEntryCsv,
    describeSellerError,
  );
  const filtered = Boolean(filter.q || kind);

  if (error) return <ErrorState message={describeError(error)} onRetry={() => refetch()} />;
  return (
    <>
      <DataTable
        columns={entryColumns}
        rows={data?.content ?? noEntries}
        rowCount={data?.totalElements ?? 0}
        getRowId={(row) => row.id}
        list={list}
        loading={isLoading}
        fetching={isFetching}
        searchPlaceholder="Sifariş nömrəsi axtar"
        rowActions={
          sellerId === null
            ? undefined
            : (row) =>
                row.kind === "PAYOUT" && !row.cancelled ? (
                  <Button variant="outline" size="sm" onClick={() => setCancelling(row)}>
                    Ləğv et
                  </Button>
                ) : null
        }
        toolbar={
          <>
            <FilterSelect
              label="Hərəkət"
              allLabel="Bütün hərəkətlər"
              value={kind}
              options={entryKindOptions}
              onChange={(value) => {
                setKind(value);
                list.resetPage();
              }}
            />
            <ExportButton onClick={exportCsv} pending={exporting} disabled={!data?.totalElements} />
          </>
        }
        empty={
          <EmptyState icon={WalletMoney} title={filtered ? "Seçimə uyğun hərəkət tapılmadı" : "Hələ hərəkət yoxdur"}>
            {filtered ? "Axtarışı və ya filtri dəyişin." : null}
          </EmptyState>
        }
      />
      {cancelling && sellerId !== null ? (
        <ConfirmDialog
          title="Ödəniş ləğv edilsin?"
          description={`${formatPrice(cancelling.amount.replace("-", ""))} yenidən satıcının qalığına qayıdacaq. Pul artıq köçürülübsə, ləğv etməyin.`}
          confirmLabel="Ödənişi ləğv et"
          destructive
          onClose={() => setCancelling(null)}
          onConfirm={async () => {
            try {
              await cancelPayout({ sellerId, payoutId: cancelling.id }).unwrap();
              toast.success("Ödəniş ləğv edildi.");
              return null;
            } catch (failure) {
              return describeRefusal(failure);
            }
          }}
        />
      ) : null}
    </>
  );
}

const productColumn = createColumnHelper<DataTableFeatures, ProductSales>();

const productColumns: DataTableColumn<ProductSales>[] = productColumn.columns([
  productColumn.accessor("name", {
    header: "Məhsul",
    meta: { label: "Məhsul", className: "min-w-32 font-bold break-words" },
    enableHiding: false,
  }),
  productColumn.accessor("items", {
    header: "Say",
    meta: { label: "Say", className: numeric },
    cell: ({ row }) => formatCount(row.original.items),
  }),
  productColumn.accessor("goods", {
    header: "Satış",
    meta: { label: "Satış", className: numeric },
    cell: ({ row }) => formatPrice(row.original.goods),
  }),
  productColumn.accessor("returned", {
    header: "Qaytarılıb",
    meta: { label: "Qaytarılıb", className: `${numeric} max-md:hidden` },
    cell: ({ row }) => formatPrice(row.original.returned),
  }),
]);

const productFields: ListFields<ProductSales> = {
  search: (row) => [row.name],
  sort: {
    name: (row) => row.name,
    items: (row) => row.items,
    goods: (row) => Number(qepikOf(row.goods)),
    returned: (row) => Number(qepikOf(row.returned)),
  },
};

function Statistics({ sellerId }: { sellerId: string | null }) {
  const [draft, setDraft] = useState(() => lastDays(30, dateStamp()));
  const [period, setPeriod] = useState(draft);
  const { data, error, isLoading, isFetching, refetch } = useGetSellerStatisticsQuery(
    { sellerId, ...period },
    { refetchOnMountOrArgChange: true },
  );
  const tiles: Tile[] = data
    ? [
        ["Satış", formatPrice(data.goods), "Endirimlərdən sonra, çatdırılmasız"],
        ["Sifariş", formatCount(data.orders), `${formatCount(data.items)} ədəd məhsul`],
        ["Qaytarılıb", formatPrice(data.returned), "Bu dövrün satışlarından"],
        ["Qazanc", formatPrice(data.earned), `Komissiya: ${formatPrice(data.commission)}`],
      ]
    : [];

  return (
    <div className="flex flex-col gap-4">
      <PeriodPicker
        period={draft}
        problem={periodProblem(draft)}
        onChange={(next) => {
          setDraft(next);
          if (!periodProblem(next)) setPeriod(next);
        }}
      />
      {data && !error ? (
        <div aria-busy={isFetching} className={cn(isFetching && "opacity-60")}>
          <Tiles tiles={tiles} />
        </div>
      ) : null}
      <ReportTable
        report={{ data: data?.products, error, isLoading, isFetching, refetch }}
        columns={productColumns}
        fields={productFields}
        getRowId={(row) => row.productId}
        sortBy="goods"
        file={`satis-${period.from}-${period.to}`}
        csv={productSalesCsv}
        searchPlaceholder="Məhsul axtar"
        note="Satışlar ödəniş gününə görə sayılır, Bakı vaxtı ilə."
      />
    </div>
  );
}

export function SellerMoney({ sellerId }: { sellerId: string | null }) {
  const { data, error, refetch } = useGetSellerAccountQuery(sellerId, { refetchOnMountOrArgChange: true });

  if (error) {
    return sellerId === null ? (
      <SellerError error={error} onRetry={() => refetch()} />
    ) : (
      <ErrorState message={describeError(error)} onRetry={() => refetch()} />
    );
  }
  if (!data) return <Skeleton className="h-96 w-full" />;
  return (
    <>
      <Tiles tiles={accountTiles(data)} />
      {sellerId === null ? null : <PayoutForm sellerId={sellerId} available={data.available} />}
      <Tabs defaultValue="entries">
        <TabsList aria-label="Hesablaşma bölmələri">
          <TabsTrigger value="entries">Hərəkətlər</TabsTrigger>
          <TabsTrigger value="statistics">Statistika</TabsTrigger>
        </TabsList>
        <TabsContent value="entries">
          <Entries sellerId={sellerId} />
        </TabsContent>
        <TabsContent value="statistics">
          <Statistics sellerId={sellerId} />
        </TabsContent>
      </Tabs>
    </>
  );
}
