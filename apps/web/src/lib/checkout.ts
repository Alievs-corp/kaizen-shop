import { addressLimits } from "@/lib/account";
import type { Address, CartItemInput, CartQuote, Fulfilment, OrderPreview, User } from "@/lib/api/types";
import { offersBody, type CartOffers } from "@/lib/cart-offers";
import { comparePrices } from "@/lib/money";
import { normalizePhone } from "@/lib/phone";

export const checkoutSteps = ["contact", "delivery", "payment"] as const;

export type CheckoutStep = (typeof checkoutSteps)[number];

export type CheckoutValues = {
  contactName: string;
  contactPhone: string;
  fulfilment: Fulfilment;
  branchId: string;
  zoneId: string;
  city: string;
  line: string;
  note: string;
};

export type CheckoutField = keyof CheckoutValues;

export type CheckoutProblem = "missing" | "phoneInvalid" | "branchMissing" | "zoneMissing";

export type CheckoutErrors = Partial<Record<CheckoutField, CheckoutProblem>>;

export const checkoutLimits = {
  contactName: addressLimits.recipientName,
  contactPhone: addressLimits.phone,
  city: addressLimits.city,
  line: addressLimits.line,
  note: addressLimits.note,
} as const;

export function checkoutValues(user: Pick<User, "name" | "phone">): CheckoutValues {
  return {
    contactName: user.name ?? "",
    contactPhone: user.phone ?? "",
    fulfilment: "PICKUP",
    branchId: "",
    zoneId: "",
    city: "",
    line: "",
    note: "",
  };
}

export function withAddress(values: CheckoutValues, address: Address): CheckoutValues {
  return { ...values, city: address.city, line: address.line, note: address.note ?? "" };
}

export function withFulfilment(values: CheckoutValues, fulfilment: Fulfilment, saved: readonly Address[]): CheckoutValues {
  const next = { ...values, fulfilment };
  const address = saved.find((item) => item.isDefault) ?? saved[0];
  const untouched = !values.city.trim() && !values.line.trim() && !values.note.trim();
  return fulfilment === "DELIVERY" && untouched && address ? withAddress(next, address) : next;
}

export function isAddressChosen(values: CheckoutValues, address: Address): boolean {
  return values.city === address.city && values.line === address.line && values.note === (address.note ?? "");
}

export function checkStep(step: CheckoutStep, values: CheckoutValues): CheckoutErrors {
  const errors: CheckoutErrors = {};
  if (step === "contact") {
    if (!values.contactName.trim()) errors.contactName = "missing";
    if (!normalizePhone(values.contactPhone)) {
      errors.contactPhone = values.contactPhone.trim() ? "phoneInvalid" : "missing";
    }
  }
  if (step === "delivery" && values.fulfilment === "PICKUP" && !values.branchId) errors.branchId = "branchMissing";
  if (step === "delivery" && values.fulfilment === "DELIVERY") {
    if (!values.zoneId) errors.zoneId = "zoneMissing";
    if (!values.city.trim()) errors.city = "missing";
    if (!values.line.trim()) errors.line = "missing";
  }
  return errors;
}

export function previewBody(items: CartItemInput[], offers: CartOffers, values: CheckoutValues) {
  const zoneId = values.fulfilment === "DELIVERY" && values.zoneId ? values.zoneId : null;
  return { cart: { items, ...offersBody(offers) }, zoneId };
}

export function orderableItems(quote: Pick<CartQuote, "lines">): CartItemInput[] {
  return quote.lines
    .filter((line) => line.quantity > 0)
    .map(({ variantId, quantity }) => ({ variantId, quantity }));
}

export function usableOffers(
  offers: CartOffers,
  { promo, bonuses, certificate }: Pick<CartQuote, "promo" | "bonuses" | "certificate">,
): CartOffers {
  return {
    promoCode: promo && !promo.problem ? offers.promoCode : "",
    bonuses: bonuses && offers.bonuses && comparePrices(bonuses.used, "0") > 0 ? bonuses.used : "",
    certificateCode: certificate && !certificate.problem ? offers.certificateCode : "",
  };
}

export function orderBody({ quote, total }: OrderPreview, offers: CartOffers, values: CheckoutValues) {
  return {
    items: orderableItems(quote),
    ...offersBody(usableOffers(offers, quote)),
    contactName: values.contactName.trim(),
    contactPhone: normalizePhone(values.contactPhone) ?? values.contactPhone,
    fulfilment: values.fulfilment,
    ...(values.fulfilment === "PICKUP"
      ? { branchId: values.branchId }
      : {
          delivery: {
            zoneId: values.zoneId,
            city: values.city.trim(),
            line: values.line.trim(),
            note: values.note.trim() || null,
          },
        }),
    expectedTotal: total,
  };
}

export type OrderBody = ReturnType<typeof orderBody>;

export function createRequestIds(newId: () => string = () => crypto.randomUUID()) {
  let last: { body: string; id: string } | null = null;
  return (body: OrderBody): string => {
    const text = JSON.stringify(body);
    if (last?.body !== text) last = { body: text, id: newId() };
    return last.id;
  };
}

const serverFields: Record<string, { step: CheckoutStep; field: CheckoutField; problem: CheckoutProblem }> = {
  contactName: { step: "contact", field: "contactName", problem: "missing" },
  contactPhone: { step: "contact", field: "contactPhone", problem: "phoneInvalid" },
  branchId: { step: "delivery", field: "branchId", problem: "branchMissing" },
  delivery: { step: "delivery", field: "zoneId", problem: "zoneMissing" },
  "delivery.zoneId": { step: "delivery", field: "zoneId", problem: "zoneMissing" },
  "delivery.city": { step: "delivery", field: "city", problem: "missing" },
  "delivery.line": { step: "delivery", field: "line", problem: "missing" },
};

const offerFields = ["promoCode", "bonuses", "certificateCode"];

export type OrderRefusal =
  | { kind: "signedOut" | "changed" | "unpaid" | "offerRefused" | "tooMany" | "failed" }
  | { kind: "invalid"; step: CheckoutStep; errors: CheckoutErrors };

export function orderRefusal(status: number, reason: string, fields: Record<string, string>): OrderRefusal {
  if (status === 401) return { kind: "signedOut" };
  if (status === 429) return { kind: "tooMany" };
  if (status === 409) return { kind: reason.startsWith("Pay for or cancel") ? "unpaid" : "changed" };
  if (status !== 400) return { kind: "failed" };
  const keys = Object.keys(fields);
  if (keys.some((key) => offerFields.includes(key))) return { kind: "offerRefused" };
  const known = keys.flatMap((key) => (Object.hasOwn(serverFields, key) ? [serverFields[key]] : []));
  const [first] = known;
  if (!first) return { kind: "failed" };
  const errors: CheckoutErrors = {};
  for (const item of known) if (item) errors[item.field] = item.problem;
  return { kind: "invalid", step: first.step, errors };
}
