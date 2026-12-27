import { z } from "zod";

import type { Fulfilment, OrderStatus, StockStatus } from "@/lib/api/types";

import { describeError, isAdminApiError } from "./api/errors";
import type { CsvValue } from "./csv";
import { formatDateTime } from "./format";
import { pagedParams, type PagedQuery } from "./list";
import { bakuDayStart, fulfilmentLabels, orderStatusLabels, orderStatusOptions } from "./orders";
import { productPayload, productValues, stockField, type ProductFormValues } from "./product-form";
import { productStatusLabels } from "./products";
import { textOf } from "./text";
import type { AdminProduct, LocalizedText, ProductPayload, ProductStatus } from "./types";

export type SellerProfile = { id: string; name: string; slug: string };

export type SellerProductRow = {
  id: string;
  name: string | LocalizedText;
  slug: string;
  status: ProductStatus;
  price: string;
  stock: number;
  image: string | null;
  updatedAt: string;
};

export type SellerProduct = Omit<AdminProduct, "seller" | "isNew">;

export type SellerProductListArgs = PagedQuery & { status: ProductStatus | ""; stock: StockStatus | "" };

export type SellerProductPayload = Omit<ProductPayload, "slug" | "status" | "isNew" | "sellerId">;

export type SellerOrderRow = {
  orderNumber: number;
  orderedAt: string;
  status: OrderStatus;
  fulfilment: Fulfilment;
  items: { lineId: string; name: string; variantName: string | null; image: string | null; quantity: number }[];
};

export type SellerOrderListArgs = {
  q: string;
  status: OrderStatus | "";
  from: string;
  to: string;
  page: number;
  size: number;
};

export const inactiveSellerText =
  "Satıcı hesabınız aktiv deyil, ona görə məhsul və sifarişlər bağlıdır. Hesabı yalnız Kaizen komandası aktivləşdirə bilər.";

export function isSellerInactive(error: unknown): boolean {
  return isAdminApiError(error) && error.status === 403;
}

export function describeSellerError(error: unknown): string {
  return isSellerInactive(error) ? inactiveSellerText : describeError(error);
}

const stockLabels: Record<StockStatus, string> = {
  IN_STOCK: "Stokda var",
  LOW_STOCK: "Az qalıb",
  OUT_OF_STOCK: "Bitib",
};

export const stockOptions = (Object.keys(stockLabels) as StockStatus[]).map((value) => ({
  value,
  label: stockLabels[value],
}));

const productColumns = { name: "name", price: "price", stock: "stock", status: "status", updatedAt: "updated" };

export function sellerProductParams({ status, stock, ...page }: SellerProductListArgs) {
  return {
    ...pagedParams(page, productColumns),
    ...(status ? { status } : {}),
    ...(stock ? { stock } : {}),
  };
}

export function sellerProductCsv(rows: readonly SellerProductRow[]): CsvValue[][] {
  return [
    ["Ad", "Slug", "Qiymət (AZN)", "Stok", "Status", "Dəyişib"],
    ...rows.map((row) => [
      textOf(row.name),
      row.slug,
      row.price,
      row.stock,
      productStatusLabels[row.status],
      formatDateTime(row.updatedAt),
    ]),
  ];
}

export function sellerProductValues(product: SellerProduct | null): ProductFormValues {
  return productValues(product ? { ...product, seller: null, isNew: false } : null);
}

export function sellerProductPayload(values: ProductFormValues): SellerProductPayload {
  const { name, description, categoryId, franchiseId, images, attributes, variants } = productPayload(values);
  return { name, description, categoryId, franchiseId, images, attributes, variants };
}

type Option = { value: string; label: string };

export function withCurrentOption(options: Option[], current: string, label: string): Option[] {
  if (!current || options.some((option) => option.value === current)) return options;
  return [{ value: current, label }, ...options];
}

export const stockFormSchema = z.object({ variants: z.array(z.object({ id: z.string(), stock: stockField })) });

export type StockFormValues = z.infer<typeof stockFormSchema>;

export type StockPayload = { variants: { id: string; stock: number; previousStock: number }[] };

export function stockValues(product: SellerProduct): StockFormValues {
  return { variants: product.variants.map(({ id, stock }) => ({ id, stock: String(stock) })) };
}

export function stockChanges(product: SellerProduct, values: StockFormValues): { indexes: number[]; body: StockPayload } {
  const before = new Map(product.variants.map(({ id, stock }) => [id, stock]));
  const changed = values.variants
    .map(({ id, stock }, index) => ({
      index,
      id,
      stock: Number.parseInt(stock, 10),
      previousStock: before.get(id) ?? 0,
    }))
    .filter(({ stock, previousStock }) => stock !== previousStock);
  return {
    indexes: changed.map(({ index }) => index),
    body: { variants: changed.map(({ id, stock, previousStock }) => ({ id, stock, previousStock })) },
  };
}

export function restoreStockIndexes(error: unknown, indexes: readonly number[]): unknown {
  if (!isAdminApiError(error)) return error;
  const fields = Object.fromEntries(
    Object.entries(error.fields).map(([key, message]) => [
      key.replace(/^variants\[(\d+)\]/, (_, sent: string) => `variants[${indexes[Number(sent)] ?? sent}]`),
      message,
    ]),
  );
  return { ...error, fields };
}

export function isStockField(path: string): boolean {
  return /^variants\.\d+\.stock$/.test(path);
}

const neverPaid: readonly OrderStatus[] = ["PENDING_PAYMENT", "EXPIRED", "CANCELLED"];

export const sellerOrderStatusOptions = orderStatusOptions.filter(({ value }) => !neverPaid.includes(value));

export function sellerOrderParams({ q, status, from, to, page, size }: SellerOrderListArgs) {
  const since = bakuDayStart(from);
  const until = bakuDayStart(to, 1);
  return {
    page,
    size,
    ...(q ? { q } : {}),
    ...(status ? { status } : {}),
    ...(since ? { from: since } : {}),
    ...(until ? { to: until } : {}),
  };
}

export function sellerOrderCsv(rows: readonly SellerOrderRow[]): CsvValue[][] {
  return [
    ["Nömrə", "Tarix", "Status", "Üsul", "Məhsul", "Variant", "Say"],
    ...rows.flatMap((row) =>
      row.items.map((item) => [
        row.orderNumber,
        formatDateTime(row.orderedAt),
        orderStatusLabels[row.status],
        fulfilmentLabels[row.fulfilment],
        item.name,
        item.variantName,
        item.quantity,
      ]),
    ),
  ];
}
