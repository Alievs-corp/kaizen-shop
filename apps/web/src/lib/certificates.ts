import type { OwnCertificate } from "@/lib/api/types";
import { comparePrices } from "@/lib/money";

export type CertificateState = "waiting" | "ready" | "empty" | "expired" | "off" | "refunding" | "refunded";

export function certificateState(
  { status, active, balance, expiresAt }: Pick<OwnCertificate, "status" | "active" | "balance" | "expiresAt">,
  now: number,
): CertificateState {
  if (status === "PENDING_PAYMENT") return "waiting";
  if (status === "REFUNDING") return "refunding";
  if (status === "REFUNDED") return "refunded";
  if (!active) return "off";
  if (expiresAt !== null && Date.parse(expiresAt) <= now) return "expired";
  return comparePrices(balance, "0") > 0 ? "ready" : "empty";
}

export function certificateRefresh({ status }: Pick<OwnCertificate, "status">): number {
  return status === "PENDING_PAYMENT" ? 5_000 : 0;
}
