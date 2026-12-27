import type { Order, OrderStatus } from "@/lib/api/types";
import { comparePrices } from "@/lib/money";

const finished: ReadonlySet<OrderStatus> = new Set(["COMPLETED", "CANCELLED", "EXPIRED", "REFUNDED"]);

const stopped: ReadonlySet<OrderStatus> = new Set(["CANCELLED", "EXPIRED", "REFUNDED"]);

export function refreshInterval(status: OrderStatus | undefined): number {
  if (!status) return 0;
  if (status === "PENDING_PAYMENT") return 5_000;
  return finished.has(status) ? 0 : 30_000;
}

export type StatusTone = "bg-sun" | "bg-mint" | "bg-mist-deep";

export function statusTone(status: OrderStatus): StatusTone {
  if (status === "PENDING_PAYMENT") return "bg-sun";
  return stopped.has(status) ? "bg-mist-deep" : "bg-mint";
}

export type ProgressStep = { status: OrderStatus; at: string | null };

export function orderProgress({ status, fulfilment, history }: Pick<Order, "status" | "fulfilment" | "history">): ProgressStep[] {
  const done: ProgressStep[] = history.map((step) => ({ status: step.status, at: step.at }));
  if (finished.has(status)) return done;
  const path: OrderStatus[] = [
    "PENDING_PAYMENT",
    "PAID",
    "PREPARING",
    fulfilment === "DELIVERY" ? "SHIPPED" : "READY",
    "COMPLETED",
  ];
  return [...done, ...path.slice(path.indexOf(status) + 1).map((next) => ({ status: next, at: null }))];
}

export type AmountKey = "subtotal" | "campaignDiscount" | "promoDiscount" | "bonusesUsed" | "certificateUsed";

export function shownDiscounts(amounts: Record<Exclude<AmountKey, "subtotal">, string>) {
  const keys = ["campaignDiscount", "promoDiscount", "bonusesUsed", "certificateUsed"] as const;
  return keys.filter((key) => comparePrices(amounts[key], "0") > 0).map((key) => ({ key, amount: amounts[key] }));
}
