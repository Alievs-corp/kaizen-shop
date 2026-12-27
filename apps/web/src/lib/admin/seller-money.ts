import { z } from "zod";

import { amountField } from "./amounts";
import type { Period } from "./analytics";
import type { CsvValue } from "./csv";
import { requiredText } from "./fields";
import { formatDateTime } from "./format";
import { pagedParams, type PagedQuery } from "./list";
import { normalizePrice } from "./product-form";

export type SellerAccount = {
  goods: string;
  commission: string;
  earned: string;
  pending: string;
  available: string;
  paidOut: string;
};

export type SellerEntryKind = "SALE" | "REFUND" | "PAYOUT" | "PAYOUT_CANCELLED";

export type SellerEntry = {
  id: string;
  kind: SellerEntryKind;
  amount: string;
  goods: string;
  commission: string;
  orderNumber: number | null;
  note: string | null;
  cancelled: boolean;
  createdAt: string;
};

export type ProductSales = { productId: string; name: string; items: number; goods: string; returned: string };

export type SellerStatistics = Period & {
  orders: number;
  items: number;
  goods: string;
  returned: string;
  commission: string;
  earned: string;
  products: ProductSales[];
};

export type SellerEntryArgs = PagedQuery & { sellerId: string | null; kind: SellerEntryKind | "" };

export type SellerStatisticsArgs = Period & { sellerId: string | null };

export type Payout = { requestId: string; amount: string; note: string };

export const entryKindLabels: Record<SellerEntryKind, string> = {
  SALE: "Satış",
  REFUND: "Geri qaytarma",
  PAYOUT: "Ödəniş",
  PAYOUT_CANCELLED: "Ləğv edilmiş ödəniş",
};

export const entryKindOptions = (Object.keys(entryKindLabels) as SellerEntryKind[]).map((value) => ({
  value,
  label: entryKindLabels[value],
}));

export function sellerMoneyPath(sellerId: string | null): string {
  return sellerId === null ? "seller" : `admin/sellers/${encodeURIComponent(sellerId)}`;
}

export function sellerEntryParams({ q, kind, sort, page, size }: Omit<SellerEntryArgs, "sellerId">) {
  return {
    ...pagedParams({ q, sort, page, size }, { createdAt: "created", amount: "amount" }),
    ...(kind ? { kind } : {}),
  };
}

export function sellerEntryCsv(rows: readonly SellerEntry[]): CsvValue[][] {
  return [
    ["Vaxt", "Növ", "Sifariş", "Məhsulların dəyəri (AZN)", "Komissiya (AZN)", "Məbləğ (AZN)", "Qeyd", "Vəziyyət"],
    ...rows.map((row) => [
      formatDateTime(row.createdAt),
      entryKindLabels[row.kind],
      row.orderNumber,
      row.goods,
      row.commission,
      row.amount,
      row.note,
      row.cancelled ? "Ləğv edilib" : null,
    ]),
  ];
}

export function productSalesCsv(rows: readonly ProductSales[]): CsvValue[][] {
  return [
    ["Məhsul", "Say", "Satış (AZN)", "Qaytarılıb (AZN)"],
    ...rows.map((row) => [row.name, row.items, row.goods, row.returned]),
  ];
}

export const maxPayoutNote = 300;

export const payoutFormSchema = z.object({
  amount: amountField("9999999.99", { positive: true }),
  note: requiredText(maxPayoutNote, "Köçürmənin nömrəsini və ya tarixini yazın"),
});

export type PayoutFormValues = z.infer<typeof payoutFormSchema>;

export function payoutPayload({ amount, note }: PayoutFormValues, requestId: string): Payout {
  return { requestId, amount: normalizePrice(amount), note };
}
