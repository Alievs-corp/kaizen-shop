import { z } from "zod";

import type { CertificatePurchaseStatus } from "@/lib/api/types";

import { wholeNumber } from "./activity";
import { amountField } from "./amounts";
import { requiredText } from "./fields";
import type { AdminRefund } from "./orders";
import { normalizePrice, toQepik } from "./product-form";

export type CertificateSales = { amounts: string[]; validMonths: number; ready: boolean };

export type CertificateSalesPayload = Pick<CertificateSales, "amounts" | "validMonths">;

export type CertificateBuy = {
  status: CertificatePurchaseStatus;
  buyerId: string;
  buyerName: string | null;
  buyerPhone: string | null;
  buyerEmail: string | null;
  paidAt: string;
  refundableUntil: string;
  refundable: boolean;
  refunds: AdminRefund[];
};

export type CertificateRefundPayload = { requestId: string; reason: string };

export const maxSaleAmounts = 12;

const smallestAmount = BigInt(100);

export const certificateSalesSchema = z
  .object({
    amounts: z.array(
      z.object({
        value: amountField("99999.99", { positive: true }).refine(
          (value) => (toQepik(value) ?? smallestAmount) >= smallestAmount,
          "Ən azı 1 ₼ yazın",
        ),
      }),
    ),
    validMonths: wholeNumber(60),
  })
  .superRefine(({ amounts }, context) => {
    const seen = new Set<bigint>();
    amounts.forEach(({ value }, index) => {
      const amount = toQepik(value);
      if (amount === null) return;
      if (seen.has(amount)) {
        context.addIssue({ code: "custom", path: ["amounts", index, "value"], message: "Bu məbləğ artıq var" });
      }
      seen.add(amount);
    });
  });

export type CertificateSalesValues = z.infer<typeof certificateSalesSchema>;

export function certificateSalesValues({ amounts, validMonths }: CertificateSales): CertificateSalesValues {
  return { amounts: amounts.map((value) => ({ value })), validMonths: String(validMonths) };
}

export function certificateSalesPayload({ amounts, validMonths }: CertificateSalesValues): CertificateSalesPayload {
  return { amounts: amounts.map(({ value }) => normalizePrice(value)), validMonths: Number(validMonths) };
}

export const certificateRefundSchema = z.object({ reason: requiredText(500, "Səbəbi yazın") });

export function refundHint(
  { status, refundable, refundableUntil }: Pick<CertificateBuy, "status" | "refundable" | "refundableUntil">,
  { active, amount, balance }: { active: boolean; amount: string; balance: string },
  now: number,
): string | null {
  if (refundable) return null;
  if (status === "REFUNDED") return "Pul karta qaytarılıb, bu sertifikat bir daha işləməyəcək.";
  if (status === "REFUNDING") return "Payriff hələ təsdiq etməyib. Nəticə gələnə qədər sertifikat işləmir.";
  if (Date.parse(refundableUntil) <= now) return "Karta qaytarma müddəti (30 gün) bitib.";
  if (balance !== amount) return "Sertifikat işlədilib, ona görə pulu karta qaytarmaq olmur.";
  return active ? null : "Pulu qaytarmaq üçün əvvəlcə sertifikatı aktiv edin.";
}
