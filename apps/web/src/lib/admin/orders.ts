import { z } from "zod";

import type { Fulfilment, Order, OrderStatus } from "@/lib/api/types";

import { amountField } from "./amounts";
import type { CsvValue } from "./csv";
import { requiredText } from "./fields";
import { formatDateTime } from "./format";
import { pagedParams, type PagedQuery } from "./list";
import { toQepik } from "./product-form";

export const orderStatusLabels: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Ödəniş gözlənilir",
  PAID: "Ödənilib",
  PREPARING: "Hazırlanır",
  SHIPPED: "Yoldadır",
  READY: "Götürməyə hazır",
  COMPLETED: "Tamamlanıb",
  CANCELLED: "Ləğv edilib",
  EXPIRED: "Ödəniş vaxtı bitib",
  REFUNDED: "Pulu qaytarılıb",
};

export const orderStatusOptions = (Object.keys(orderStatusLabels) as OrderStatus[]).map((value) => ({
  value,
  label: orderStatusLabels[value],
}));

export const orderActionLabels: Partial<Record<OrderStatus, string>> = {
  PREPARING: "Hazırlamağa başla",
  SHIPPED: "Kuryerə verildi",
  READY: "Götürməyə hazırdır",
  COMPLETED: "Müştəriyə verildi",
  CANCELLED: "Sifarişi ləğv et",
};

export const fulfilmentLabels: Record<Fulfilment, string> = {
  PICKUP: "Filialdan götürmə",
  DELIVERY: "Çatdırılma",
};

export const fulfilmentOptions = (Object.keys(fulfilmentLabels) as Fulfilment[]).map((value) => ({
  value,
  label: fulfilmentLabels[value],
}));

export type AdminOrderRow = {
  id: string;
  number: number;
  status: OrderStatus;
  fulfilment: Fulfilment;
  contactName: string;
  contactPhone: string;
  place: string;
  itemCount: number;
  total: string;
  createdAt: string;
};

export type AdminOrderStep = {
  status: OrderStatus;
  actorId: string | null;
  actorName: string | null;
  note: string | null;
  at: string;
};

export type AdminOrder = { order: Order; userId: string; next: OrderStatus[]; steps: AdminOrderStep[] };

export type PaymentStatus = "STARTING" | "PENDING" | "PAID" | "FAILED" | "RETURNED" | "REVIEW";

export type RefundStatus = "PENDING" | "SENDING" | "DONE" | "FAILED";

export type AdminPayment = {
  id: string;
  status: PaymentStatus;
  amount: string;
  reference: string | null;
  createdAt: string;
  paidAt: string | null;
};

export type AdminRefund = {
  id: string;
  requestId: string;
  paymentId: string | null;
  kind: "STAFF" | "UNUSED_PAYMENT";
  status: RefundStatus;
  goods: string;
  delivery: string;
  money: string;
  bonuses: string;
  certificate: string;
  reason: string;
  problem: string | null;
  actorId: string | null;
  actorName: string | null;
  createdAt: string;
};

export type Refundable = { open: boolean; goods: string; delivery: string; until: string | null };

export type OrderPayments = { payments: AdminPayment[]; refunds: AdminRefund[]; refundable: Refundable };

export const paymentStatusLabels: Record<PaymentStatus, string> = {
  STARTING: "Açılır",
  PENDING: "Gözlənilir",
  PAID: "Ödənilib",
  FAILED: "Alınmayıb",
  RETURNED: "Karta qaytarılıb",
  REVIEW: "Yoxlanmalıdır",
};

export const refundStatusLabels: Record<RefundStatus, string> = {
  PENDING: "Növbədədir",
  SENDING: "Təsdiq gözlənilir",
  DONE: "Qaytarılıb",
  FAILED: "Alınmayıb",
};

export type OrderListArgs = PagedQuery & {
  status: OrderStatus | "";
  fulfilment: Fulfilment | "";
  branchId: string;
  userId?: string;
  from: string;
  to: string;
};

const columns = {
  number: "number",
  total: "total",
  status: "status",
  contactName: "name",
  createdAt: "created",
};

const dayPattern = /^\d{4}-\d{2}-\d{2}$/;

export function bakuDayStart(day: string, daysLater = 0): string | null {
  if (!dayPattern.test(day)) return null;
  const start = Date.parse(`${day}T00:00:00+04:00`);
  return Number.isNaN(start) ? null : new Date(start + daysLater * 86_400_000).toISOString();
}

export function orderParams({ status, fulfilment, branchId, userId, from, to, ...page }: OrderListArgs) {
  const since = bakuDayStart(from);
  const until = bakuDayStart(to, 1);
  return {
    ...pagedParams(page, columns),
    ...(status ? { status } : {}),
    ...(fulfilment ? { fulfilment } : {}),
    ...(branchId ? { branchId } : {}),
    ...(userId ? { userId } : {}),
    ...(since ? { from: since } : {}),
    ...(until ? { to: until } : {}),
  };
}

export function orderCsv(rows: readonly AdminOrderRow[]): CsvValue[][] {
  return [
    ["Nömrə", "Status", "Alıcı", "Telefon", "Üsul", "Yer", "Məhsul sayı", "Cəmi (AZN)", "Tarix"],
    ...rows.map((row) => [
      row.number,
      orderStatusLabels[row.status],
      row.contactName,
      row.contactPhone,
      fulfilmentLabels[row.fulfilment],
      row.place,
      row.itemCount,
      row.total,
      formatDateTime(row.createdAt),
    ]),
  ];
}

export const maxOrderNote = 500;

export function refundFormSchema({ goods, delivery }: Pick<Refundable, "goods" | "delivery">) {
  return z
    .object({
      goods: amountField(goods),
      delivery: amountField(delivery),
      reason: requiredText(maxOrderNote, "Səbəbi yazın"),
    })
    .refine(({ goods: first, delivery: second }) => [first, second].some((amount) => toQepik(amount) !== BigInt(0)), {
      path: ["goods"],
      message: "Qaytarılacaq məbləği yazın",
    });
}

export type RefundFormValues = z.infer<ReturnType<typeof refundFormSchema>>;

export type RefundPayload = RefundFormValues & { requestId: string };

export type RefundOutcome = { ok: boolean; text: string };

export function refundOutcome(payments: OrderPayments, requestId: string): RefundOutcome {
  const refund = payments.refunds.find((item) => item.requestId === requestId);
  if (refund?.status === "DONE") return { ok: true, text: "Pul qaytarıldı." };
  if (refund?.status === "FAILED") {
    return { ok: false, text: `Payriff geri qaytarmanı qəbul etmədi. ${refund.problem ?? ""}`.trim() };
  }
  return {
    ok: false,
    text: "Payriff hələ təsdiq etməyib. Yenidən göndərməyin, nəticə burada özü yenilənəcək.",
  };
}

export function awaitsProvider({ payments, refunds }: OrderPayments): boolean {
  return (
    payments.some(({ status }) => status === "STARTING" || status === "PENDING") ||
    refunds.some(({ status }) => status === "PENDING" || status === "SENDING")
  );
}
