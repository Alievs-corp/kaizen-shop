import { z } from "zod";

import { amountField } from "./amounts";
import { normalizePrice } from "./product-form";

export type CommissionRates = { defaultPercent: string; categories: { categoryId: string; percent: string }[] };

export const commissionFormSchema = z.object({
  defaultPercent: amountField("100"),
  categories: z.array(z.object({ categoryId: z.string(), percent: amountField("100", { optional: true }) })),
});

export type CommissionFormValues = z.infer<typeof commissionFormSchema>;

export function commissionValues(rates: CommissionRates, categoryIds: readonly string[]): CommissionFormValues {
  const percents = new Map(rates.categories.map(({ categoryId, percent }) => [categoryId, percent]));
  return {
    defaultPercent: rates.defaultPercent,
    categories: categoryIds.map((categoryId) => ({ categoryId, percent: percents.get(categoryId) ?? "" })),
  };
}

export function commissionPayload({ defaultPercent, categories }: CommissionFormValues): CommissionRates {
  return {
    defaultPercent: normalizePrice(defaultPercent),
    categories: categories
      .filter(({ percent }) => percent !== "")
      .map(({ categoryId, percent }) => ({ categoryId, percent: normalizePrice(percent) })),
  };
}

export function filledRows(values: CommissionFormValues): number[] {
  return values.categories.flatMap(({ percent }, index) => (percent === "" ? [] : [index]));
}
