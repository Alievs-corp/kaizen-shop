import { z } from "zod";

import { rankNames } from "@/lib/account";
import type { BonusEntry, BonusKind, LoyaltyProgramme, Rank } from "@/lib/api/types";

import { amountField } from "./amounts";
import type { CsvValue } from "./csv";
import { requiredText } from "./fields";
import { formatDateTime } from "./format";
import { pagedParams, type PagedQuery } from "./list";
import { normalizePrice, toQepik } from "./product-form";

export type BonusAccount = {
  userId: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  balance: string;
  spentTotal: string;
  rank: Rank;
  updatedAt: string;
};

export type BonusCustomer = Pick<BonusAccount, "userId" | "name" | "phone" | "email">;

export type AdminBonusEntry = BonusEntry & {
  purchaseAmount: string;
  note: string | null;
  actorName: string | null;
};

export type Adjustment = { requestId: string; amount: string; note: string };

const percent = amountField("100");

export const rulesFormSchema = z
  .object({
    active: z.boolean(),
    earnPercent: percent,
    maxSpendPercent: percent,
    minSpendTotal: amountField("999999.99"),
    referrerBonus: amountField("9999.99"),
    refereeBonus: amountField("9999.99"),
    ranks: z.array(
      z.object({
        rank: z.enum(["KOHAI", "SENPAI", "SENSEI", "SHOGUN"]),
        threshold: amountField("99999999.99", { optional: true }),
        extraPercent: percent,
      }),
    ),
  })
  .superRefine(({ ranks }, context) => {
    let previous = BigInt(0);
    ranks.forEach(({ rank, threshold }, index) => {
      const reached = rank === "KOHAI" ? null : toQepik(threshold);
      if (reached === null) return;
      if (reached <= previous) {
        context.addIssue({
          code: "custom",
          path: ["ranks", index, "threshold"],
          message: "Əvvəlki rütbənin həddindən böyük olmalıdır",
        });
      }
      previous = reached;
    });
  });

export type RulesFormValues = z.infer<typeof rulesFormSchema>;

export function rulesValues(rules: LoyaltyProgramme): RulesFormValues {
  return {
    active: rules.active,
    earnPercent: rules.earnPercent,
    maxSpendPercent: rules.maxSpendPercent,
    minSpendTotal: rules.minSpendTotal,
    referrerBonus: rules.referrerBonus,
    refereeBonus: rules.refereeBonus,
    ranks: rules.ranks.map(({ rank, threshold, extraPercent }) => ({
      rank,
      threshold: threshold ?? "",
      extraPercent,
    })),
  };
}

export function rulesPayload(values: RulesFormValues): LoyaltyProgramme {
  return {
    active: values.active,
    earnPercent: normalizePrice(values.earnPercent),
    maxSpendPercent: normalizePrice(values.maxSpendPercent),
    minSpendTotal: normalizePrice(values.minSpendTotal),
    referrerBonus: normalizePrice(values.referrerBonus),
    refereeBonus: normalizePrice(values.refereeBonus),
    ranks: values.ranks.map(({ rank, threshold, extraPercent }) => ({
      rank,
      threshold: threshold ? normalizePrice(threshold) : null,
      extraPercent: normalizePrice(extraPercent),
    })),
  };
}

export const maxNote = 300;

export const adjustmentFormSchema = z.object({
  amount: z
    .string()
    .trim()
    .refine(
      (value) => /^-?\d{1,6}(?:[.,]\d{1,2})?$/.test(value) && /[1-9]/.test(value),
      "5 və ya -5.50 kimi yazın, ən çox 999999.99",
    ),
  note: requiredText(maxNote, "Səbəbi yazın"),
});

export type AdjustmentFormValues = z.infer<typeof adjustmentFormSchema>;

export function adjustmentPayload(values: AdjustmentFormValues, requestId: string): Adjustment {
  return { requestId, amount: normalizePrice(values.amount), note: values.note };
}

export const bonusKindLabels: Record<BonusKind, string> = {
  PURCHASE: "Alış",
  PURCHASE_REFUND: "Alışın qaytarılması",
  SPEND: "Bonusla ödəniş",
  SPEND_RETURN: "Bonusun qaytarılması",
  REFERRAL: "Dost dəvəti",
  REFERRAL_RETURN: "Dəvət bonusunun ləğvi",
  QUEST: "Bonus tapşırığı",
  QUEST_RETURN: "Tapşırıq bonusunun ləğvi",
  ADJUSTMENT: "Əl ilə düzəliş",
};

const accountColumns = { balance: "balance", spentTotal: "spent", updatedAt: "updated" };

export function bonusAccountParams(args: PagedQuery) {
  return pagedParams(args, accountColumns);
}

export function bonusAccountCsv(rows: readonly BonusAccount[]): CsvValue[][] {
  return [
    ["Ad", "Telefon", "E-poçt", "Bonus balansı", "Alışların cəmi (AZN)", "Rütbə", "Son hərəkət"],
    ...rows.map((row) => [
      row.name,
      row.phone,
      row.email,
      row.balance,
      row.spentTotal,
      rankNames[row.rank],
      formatDateTime(row.updatedAt),
    ]),
  ];
}

export function bonusEntryCsv(rows: readonly AdminBonusEntry[]): CsvValue[][] {
  return [
    ["Vaxt", "Növ", "Bonus", "Qalıq", "Alış məbləği (AZN)", "Qeyd", "Əməkdaş", "İstinad"],
    ...rows.map((row) => [
      formatDateTime(row.createdAt),
      bonusKindLabels[row.kind],
      row.amount,
      row.balanceAfter,
      row.purchaseAmount,
      row.note,
      row.actorName,
      row.reference,
    ]),
  ];
}
