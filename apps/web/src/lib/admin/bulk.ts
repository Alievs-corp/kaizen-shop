import { z } from "zod";

import { maxStock, normalizePrice, priceField, stockField, toQepik } from "./product-form";
import type { BulkPayload } from "./types";

export const bulkLimit = 100;

export const priceModes = {
  KEEP: "Dəyişmə",
  SET: "Yeni qiymət təyin et",
  INCREASE_PERCENT: "Faizlə artır",
  DECREASE_PERCENT: "Faizlə endir",
} as const;

export const stockModes = {
  KEEP: "Dəyişmə",
  SET: "Yeni say təyin et",
  ADD: "Əlavə et və ya çıx",
} as const;

type Mode<Modes> = Extract<keyof Modes, string>;

export const bulkFormSchema = z
  .object({
    priceMode: z.enum(Object.keys(priceModes) as [Mode<typeof priceModes>, ...Mode<typeof priceModes>[]]),
    priceValue: z.string().trim(),
    stockMode: z.enum(Object.keys(stockModes) as [Mode<typeof stockModes>, ...Mode<typeof stockModes>[]]),
    stockValue: z.string().trim(),
  })
  .superRefine((values, context) => {
    const report = (path: string, message: string) => context.addIssue({ code: "custom", path: [path], message });
    if (values.priceMode === "KEEP" && values.stockMode === "KEEP") {
      report("priceMode", "Qiymət və ya stok üçün dəyişiklik seçin");
    }
    if (values.priceMode === "SET" && !priceField.safeParse(values.priceValue).success) {
      report("priceValue", "0-dan böyük qiymət yazın, məsələn 49.90");
    }
    if (values.priceMode === "INCREASE_PERCENT" || values.priceMode === "DECREASE_PERCENT") {
      const percent = toQepik(values.priceValue);
      if (percent === null || percent <= BigInt(0)) report("priceValue", "0-dan böyük faiz yazın, məsələn 15");
      else if (values.priceMode === "DECREASE_PERCENT" && percent >= BigInt(10_000)) {
        report("priceValue", "Endirim 100 faizdən az olmalıdır");
      }
    }
    if (values.stockMode === "SET" && !stockField.safeParse(values.stockValue).success) {
      report("stockValue", "0 və ya müsbət tam ədəd yazın");
    }
    if (values.stockMode === "ADD") {
      const amount = /^[+-]?\d{1,7}$/.test(values.stockValue) ? Number(values.stockValue) : 0;
      if (amount === 0 || Math.abs(amount) > maxStock) report("stockValue", "Tam ədəd yazın, məsələn 10 və ya -3");
    }
  });

export type BulkFormValues = z.infer<typeof bulkFormSchema>;

export function bulkPayload(productIds: readonly string[], values: BulkFormValues): BulkPayload {
  return {
    productIds: [...productIds],
    price:
      values.priceMode === "KEEP" ? null : { mode: values.priceMode, value: normalizePrice(values.priceValue) },
    stock: values.stockMode === "KEEP" ? null : { mode: values.stockMode, value: Number(values.stockValue) },
  };
}

export function bulkFieldPath(path: string): keyof BulkFormValues | null {
  if (path === "price.value") return "priceValue";
  if (path === "stock.value") return "stockValue";
  return null;
}
