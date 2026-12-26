import type { BonusStanding, LoyaltyProgramme, PersonalOffer, RankStep } from "@/lib/api/types";
import { formatAmount, formatPrice, qepikOf } from "@/lib/money";

export function formatChange(amount: string): string {
  return qepikOf(amount) > BigInt(0) ? `+${formatAmount(amount)}` : formatAmount(amount);
}

export function discountText({
  discountType,
  discountValue,
}: Pick<PersonalOffer, "discountType" | "discountValue">) {
  return discountType === "PERCENT" ? `-${formatAmount(discountValue)}%` : `-${formatPrice(discountValue)}`;
}

export function rankProgress(
  { rank, spentTotal, toNextRank }: Pick<BonusStanding, "rank" | "spentTotal" | "toNextRank">,
  ranks: readonly RankStep[],
): number {
  if (toNextRank === null) return 100;
  const spent = qepikOf(spentTotal);
  const start = qepikOf(ranks.find((step) => step.rank === rank)?.threshold ?? "0");
  const span = spent + qepikOf(toNextRank) - start;
  if (span <= BigInt(0) || spent <= start) return 0;
  return Number(((spent - start) * BigInt(100)) / span);
}

export type ReachableRank = RankStep & { threshold: string };

export function reachableRanks({ ranks }: Pick<LoyaltyProgramme, "ranks">): ReachableRank[] {
  return ranks.filter((step): step is ReachableRank => step.threshold !== null);
}

export type ReferralProblem =
  "codeUnknown" | "codeOwn" | "tooLate" | "mutual" | "alreadyInvited" | "tooMany" | "failed";

const refusals: Record<string, ReferralProblem> = {
  "Unknown referral code": "codeUnknown",
  "This is your own code": "codeOwn",
  "A referral code works only before the first purchase": "tooLate",
  "You invited this customer": "mutual",
  "A referral code was already used": "alreadyInvited",
};

export function referralProblem({
  status,
  reason,
  fields,
}: {
  status: number;
  reason: string;
  fields: Record<string, string>;
}): ReferralProblem {
  if (status === 429) return "tooMany";
  const message = fields.code ?? reason;
  if (Object.hasOwn(refusals, message)) return refusals[message] ?? "failed";
  return status === 400 ? "codeUnknown" : "failed";
}
