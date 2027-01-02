"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { Add, Eye, WalletMoney } from "iconsax-reactjs";
import { useState } from "react";

import { CustomerPicker } from "@/components/admin/customer-picker";
import { DataTable, type DataTableColumn, type DataTableFeatures } from "@/components/admin/data-table";
import { ExportButton } from "@/components/admin/export-button";
import { FormSheet } from "@/components/admin/form-sheet";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { useViewer } from "@/components/admin/viewer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCsvExport } from "@/hooks/use-csv-export";
import { useListState } from "@/hooks/use-list-state";
import { describeError } from "@/lib/admin/api/errors";
import { loyaltyApi, useGetBonusAccountsQuery } from "@/lib/admin/api/loyalty";
import { contactOf, formatDateTime } from "@/lib/admin/format";
import { bonusAccountCsv, type BonusAccount, type BonusCustomer } from "@/lib/admin/loyalty";
import { customerLabel } from "@/lib/admin/promotions";
import { useAppDispatch } from "@/lib/admin/store";
import { rankNames } from "@/lib/account";
import { formatAmount, formatPrice } from "@/lib/money";

import { AccountSheet } from "./account-sheet";

const column = createColumnHelper<DataTableFeatures, BonusAccount>();

const columns: DataTableColumn<BonusAccount>[] = column.columns([
  column.accessor("name", {
    header: "Müştəri",
    meta: { label: "Müştəri" },
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => <span className="font-bold break-words">{row.original.name || "Ad yazılmayıb"}</span>,
  }),
  column.accessor(contactOf, {
    id: "contact",
    header: "Əlaqə",
    meta: { label: "Əlaqə", className: "whitespace-nowrap tabular-nums" },
    enableSorting: false,
  }),
  column.accessor("balance", {
    header: "Bonus",
    meta: { label: "Bonus", className: "text-right whitespace-nowrap tabular-nums" },
    cell: ({ row: { original } }) =>
      original.balance.startsWith("-") ? (
        <Badge variant="danger">{formatAmount(original.balance)}</Badge>
      ) : (
        formatAmount(original.balance)
      ),
  }),
  column.accessor("spentTotal", {
    header: "Alışların cəmi",
    meta: { label: "Alışların cəmi", className: "text-right whitespace-nowrap tabular-nums" },
    cell: ({ row }) => formatPrice(row.original.spentTotal),
  }),
  column.accessor("rank", {
    header: "Rütbə",
    meta: { label: "Rütbə", className: "max-sm:hidden" },
    enableSorting: false,
    cell: ({ row }) => <Badge variant="outline">{rankNames[row.original.rank]}</Badge>,
  }),
  column.accessor("updatedAt", {
    header: "Son hərəkət",
    meta: { label: "Son hərəkət", className: "whitespace-nowrap tabular-nums max-lg:hidden" },
    cell: ({ row }) => formatDateTime(row.original.updatedAt),
  }),
]);

const noAccounts: BonusAccount[] = [];

export function AccountsView() {
  const canManage = useViewer().role === "ADMIN";
  const dispatch = useAppDispatch();
  const list = useListState({ sorting: [{ id: "updatedAt", desc: true }] });
  const [picking, setPicking] = useState(false);
  const [opened, setOpened] = useState<BonusCustomer | null>(null);
  const filter = { q: list.query, sort: list.sorting[0] ?? null };
  const { data, error, isLoading, isFetching, refetch } = useGetBonusAccountsQuery(
    { ...filter, page: list.pagination.pageIndex, size: list.pagination.pageSize },
    { refetchOnMountOrArgChange: true },
  );
  const { exporting, exportCsv } = useCsvExport(
    "bonus-hesablari",
    (page, size) =>
      dispatch(
        loyaltyApi.endpoints.getBonusAccounts.initiate(
          { ...filter, page, size },
          { subscribe: false, forceRefetch: true },
        ),
      ).unwrap(),
    bonusAccountCsv,
  );

  return (
    <>
      <PageHeader
        title="Bonus hesabları"
        description="Müştərinin hesabı ilk bonus hərəkətindən sonra burada görünür."
        actions={
          <>
            <ExportButton onClick={exportCsv} pending={exporting} disabled={!data?.totalElements} />
            {canManage ? (
              <Button onClick={() => setPicking(true)}>
                <Add />
                Müştəriyə bonus yaz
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
          rows={data?.content ?? noAccounts}
          rowCount={data?.totalElements ?? 0}
          getRowId={(row) => row.userId}
          list={list}
          loading={isLoading}
          fetching={isFetching}
          searchPlaceholder="Ad, e-poçt və ya telefon üzrə axtar"
          rowActions={(row) => (
            <Button
              variant="outline"
              size="sm"
              aria-label={`Hərəkətlərə bax: ${customerLabel(row)}`}
              onClick={() => setOpened(row)}
            >
              <Eye />
              Bax
            </Button>
          )}
          empty={
            <EmptyState
              icon={WalletMoney}
              title={filter.q ? "Uyğun hesab tapılmadı" : "Hələ bonus hesabı yoxdur"}
            >
              {filter.q ? "Axtarışı dəyişin. Bonus hərəkəti olmayan müştəri burada görünmür." : null}
            </EmptyState>
          }
        />
      )}
      {picking ? (
        <FormSheet
          title="Müştəri seçin"
          description="Seçdiyiniz müştərinin bonus hesabı açılacaq."
          onClose={() => setPicking(false)}
        >
          <CustomerPicker
            onPick={({ id, name, phone, email }) => {
              setPicking(false);
              setOpened({ userId: id, name, phone, email });
            }}
          />
        </FormSheet>
      ) : null}
      {opened ? (
        <AccountSheet
          key={opened.userId}
          customer={opened}
          canManage={canManage}
          onClose={() => setOpened(null)}
        />
      ) : null}
    </>
  );
}
