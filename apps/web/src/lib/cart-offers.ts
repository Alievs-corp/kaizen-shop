import type { CartQuote, LoyaltyProgramme, OfferProblem } from "@/lib/api/types";
import { comparePrices, qepikOf } from "@/lib/money";

export type CartOffers = { promoCode: string; bonuses: string; certificateCode: string };

export type OwnedOffers = { owner: string | null; offers: CartOffers };

export const noOffers: CartOffers = { promoCode: "", bonuses: "", certificateCode: "" };

export const maxCodeLength = 40;

export function readBonusAmount(value: string): string | null {
  const amount = value.trim().replace(",", ".");
  return /^\d{1,8}(?:\.\d{1,2})?$/.test(amount) && /[1-9]/.test(amount) ? amount : null;
}

function readCode(value: unknown): string {
  return typeof value === "string" ? value.trim().slice(0, maxCodeLength) : "";
}

const unowned: OwnedOffers = { owner: null, offers: noOffers };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function parseOwnedOffers(raw: string | null): OwnedOffers {
  try {
    const value: unknown = JSON.parse(raw ?? "null");
    if (!isRecord(value) || !isRecord(value.offers)) return unowned;
    const { owner } = value;
    if (owner !== null && typeof owner !== "string") return unowned;
    const { promoCode, bonuses, certificateCode } = value.offers;
    return {
      owner,
      offers: {
        promoCode: readCode(promoCode),
        bonuses: (typeof bonuses === "string" && readBonusAmount(bonuses)) || "",
        certificateCode: readCode(certificateCode),
      },
    };
  } catch {
    return unowned;
  }
}

export function offersFor(stored: OwnedOffers, person: string | null): OwnedOffers {
  if (stored.owner === person) return stored;
  return { owner: person, offers: stored.owner === null ? stored.offers : noOffers };
}

export function lostSession(quote: Pick<CartQuote, "bonuses">, person: string | null): boolean {
  return person !== null && quote.bonuses === null;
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
  { total, bonuses, certificate }: Pick<CartQuote, "total" | "bonuses" | "certificate">,
  wanted: string,
  programme: Pick<LoyaltyProgramme, "active" | "maxSpendPercent" | "minSpendTotal"> | null | undefined,
): BonusNote {
  if (!programme || !bonuses) return null;
  const { balance, available, used } = bonuses;
  const sign = comparePrices(balance, "0");
  if (sign < 0) return "debt";
  if (sign === 0) return "none";
  if (comparePrices(available, "0") === 0) {
    const due = qepikOf(total) + qepikOf(certificate?.used ?? "0") + qepikOf(used);
    if (due === 0n) return null;
    if (!programme.active || comparePrices(programme.maxSpendPercent, "0") === 0) return "closed";
    return due < qepikOf(programme.minSpendTotal) ? "belowMinimum" : null;
  }
  return wanted && comparePrices(wanted, used) > 0 ? "capped" : null;
}

export type QuoteFailure = "tooMany" | "offers" | "failed";

export function quoteFailure(status: number, offers: CartOffers): QuoteFailure {
  if (status === 429) return "tooMany";
  return status === 400 && hasOffers(offers) ? "offers" : "failed";
}
