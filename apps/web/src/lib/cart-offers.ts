import type { LoyaltyProgramme, OfferProblem, QuoteBonuses } from "@/lib/api/types";
import { comparePrices } from "@/lib/money";

export type CartOffers = { promoCode: string; bonuses: string; certificateCode: string };

export const noOffers: CartOffers = { promoCode: "", bonuses: "", certificateCode: "" };

export const maxCodeLength = 40;

export function readBonusAmount(value: string): string | null {
  const amount = value.trim().replace(",", ".");
  return /^\d{1,8}(?:\.\d{1,2})?$/.test(amount) && /[1-9]/.test(amount) ? amount : null;
}

function readCode(value: unknown): string {
  return typeof value === "string" ? value.trim().slice(0, maxCodeLength) : "";
}

export function parseOffers(raw: string | null): CartOffers {
  try {
    const value: unknown = JSON.parse(raw ?? "null");
    if (typeof value !== "object" || value === null) return noOffers;
    const { promoCode, bonuses, certificateCode } = value as Record<string, unknown>;
    return {
      promoCode: readCode(promoCode),
      bonuses: (typeof bonuses === "string" && readBonusAmount(bonuses)) || "",
      certificateCode: readCode(certificateCode),
    };
  } catch {
    return noOffers;
  }
}

export function hasOffers(offers: CartOffers): boolean {
  return Object.values(offers).some(Boolean);
}

export function offersBody(offers: CartOffers): Partial<CartOffers> {
  return Object.fromEntries(Object.entries(offers).filter(([, value]) => value));
}

const promoProblems = [
  "UNKNOWN",
  "NOT_STARTED",
  "EXPIRED",
  "USED_UP",
  "ALREADY_USED",
  "BELOW_MINIMUM",
  "NOTHING_TO_DISCOUNT",
] as const satisfies readonly OfferProblem[];

const certificateProblems = ["UNKNOWN", "EXPIRED", "EMPTY"] as const satisfies readonly OfferProblem[];

export type PromoProblemKey = (typeof promoProblems)[number] | "UNKNOWN_GUEST" | "OTHER";

export type CertificateProblemKey = (typeof certificateProblems)[number] | "OTHER";

export function promoProblemKey(problem: OfferProblem, signedIn: boolean): PromoProblemKey {
  if (problem === "UNKNOWN" && !signedIn) return "UNKNOWN_GUEST";
  return promoProblems.find((known) => known === problem) ?? "OTHER";
}

export function certificateProblemKey(problem: OfferProblem): CertificateProblemKey {
  return certificateProblems.find((known) => known === problem) ?? "OTHER";
}

export type BonusNote = "debt" | "none" | "belowMinimum" | "closed" | "capped" | null;

export function bonusNote(
  { balance, available, used }: QuoteBonuses,
  wanted: string,
  programme: Pick<LoyaltyProgramme, "active" | "maxSpendPercent" | "minSpendTotal"> | null,
): BonusNote {
  const sign = comparePrices(balance, "0");
  if (sign < 0) return "debt";
  if (sign === 0) return "none";
  if (comparePrices(available, "0") === 0) {
    const open = programme?.active === true && comparePrices(programme.maxSpendPercent, "0") > 0;
    return open && comparePrices(programme.minSpendTotal, "0") > 0 ? "belowMinimum" : "closed";
  }
  return wanted && comparePrices(wanted, used) > 0 ? "capped" : null;
}

export type QuoteFailure = "tooMany" | "offers" | "failed";

export function quoteFailure(status: number, offers: CartOffers): QuoteFailure {
  if (status === 429) return "tooMany";
  return status === 400 && hasOffers(offers) ? "offers" : "failed";
}
