import { z } from "zod";

import type { DiscountType } from "@/lib/api/types";
import { formatAmount, formatPrice } from "@/lib/money";

import { dateField, wholeNumber, type RecordStatus } from "./activity";
import { amountField } from "./amounts";
import { fromBakuInput, isBakuInput, toBakuInput } from "./baku-time";
import type { CsvValue } from "./csv";
import { localizedField, localizedValues, textField } from "./fields";
import { formatDateTime } from "./format";
import { pagedParams, type PagedQuery } from "./list";
import { normalizePrice, toQepik } from "./product-form";
import type { LocalizedInput, LocalizedText } from "./types";

export const discountTypes = ["PERCENT", "AMOUNT"] as const satisfies readonly DiscountType[];

export const discountTypeLabels: Record<DiscountType, string> = { PERCENT: "Faiz (%)", AMOUNT: "Məbləğ (₼)" };

export function discountLabel(offer: { discountType: DiscountType; discountValue: string }): string {
  return offer.discountType === "PERCENT"
    ? `${formatAmount(offer.discountValue)}%`
    : formatPrice(offer.discountValue);
}

const discountFields = {
  discountType: z.enum(discountTypes),
  discountValue: amountField("999999.99", { positive: true }),
};

type DiscountValues = { discountType: DiscountType; discountValue: string };

function percentFits({ discountType, discountValue }: DiscountValues): boolean {
  return discountType !== "PERCENT" || (toQepik(discountValue) ?? BigInt(0)) <= BigInt(100_00);
}

const percentIssue = { path: ["discountValue"], message: "Faiz 100-dən çox ola bilməz" };

const periodIssue = { path: ["endsAt"], message: "Bitmə vaxtı başlama vaxtından sonra olmalıdır" };

const optionalDate = z.string().refine((value) => value === "" || isBakuInput(value), "Tarix və saatı seçin");

export const campaignScopes = ["ALL", "CATEGORY", "FRANCHISE", "PRODUCT"] as const;

export type CampaignScope = (typeof campaignScopes)[number];

export type TargetScope = Exclude<CampaignScope, "ALL">;

export const campaignScopeLabels: Record<CampaignScope, string> = {
  ALL: "Bütün məhsullar",
  CATEGORY: "Kateqoriyalar",
  FRANCHISE: "Anime kainatları",
  PRODUCT: "Seçilmiş məhsullar",
};

export const maxTargets = 200;

export function missingTargets(chosen: readonly string[], options: readonly { value: string }[]): string[] {
  const known = new Set(options.map((option) => option.value));
  return chosen.filter((id) => !known.has(id));
}

export type AdminCampaign = {
  id: string;
  name: LocalizedText;
  discountType: DiscountType;
  discountValue: string;
  scope: CampaignScope;
  targetIds: string[];
  startsAt: string;
  endsAt: string;
  active: boolean;
};

export type CampaignPayload = Omit<AdminCampaign, "id" | "name"> & { name: LocalizedInput };

const targetList = z.array(z.string());

export const campaignFormSchema = z
  .object({
    ...discountFields,
    name: localizedField(120, "Azərbaycan dilində ad yazın"),
    scope: z.enum(campaignScopes),
    targetIds: z.object({ CATEGORY: targetList, FRANCHISE: targetList, PRODUCT: targetList }),
    startsAt: dateField,
    endsAt: dateField,
    active: z.boolean(),
  })
  .refine(percentFits, percentIssue)
  .refine((values) => values.endsAt > values.startsAt, periodIssue)
  .superRefine(({ scope, targetIds }, context) => {
    if (scope === "ALL") return;
    const count = targetIds[scope].length;
    if (count > 0 && count <= maxTargets) return;
    context.addIssue({
      code: "custom",
      path: ["targetIds"],
      message: count === 0 ? "Kampaniyanın nəyə aid olduğunu seçin" : `Ən çox ${maxTargets} seçim ola bilər`,
    });
  });

export type CampaignFormValues = z.infer<typeof campaignFormSchema>;

export function campaignValues(campaign: AdminCampaign | null): CampaignFormValues {
  const targets = (scope: TargetScope) => (campaign?.scope === scope ? campaign.targetIds : []);
  return {
    name: localizedValues(campaign?.name),
    discountType: campaign?.discountType ?? "PERCENT",
    discountValue: campaign?.discountValue ?? "",
    scope: campaign?.scope ?? "ALL",
    targetIds: {
      CATEGORY: targets("CATEGORY"),
      FRANCHISE: targets("FRANCHISE"),
      PRODUCT: targets("PRODUCT"),
    },
    startsAt: toBakuInput(campaign?.startsAt),
    endsAt: toBakuInput(campaign?.endsAt),
    active: campaign?.active ?? true,
  };
}

export function campaignPayload(values: CampaignFormValues): CampaignPayload {
  return {
    ...values,
    discountValue: normalizePrice(values.discountValue),
    targetIds: values.scope === "ALL" ? [] : values.targetIds[values.scope],
    startsAt: fromBakuInput(values.startsAt),
    endsAt: fromBakuInput(values.endsAt),
  };
}

export const campaignStatuses = {
  running: { id: "running", label: "Davam edir", tone: "success" },
  upcoming: { id: "upcoming", label: "Hələ başlamayıb", tone: "warning" },
  ended: { id: "ended", label: "Bitib", tone: "outline" },
  off: { id: "off", label: "Söndürülüb", tone: "neutral" },
} as const satisfies Record<string, RecordStatus<string>>;

export type CampaignStatusId = keyof typeof campaignStatuses;

export function campaignStatus(
  campaign: Pick<AdminCampaign, "active" | "startsAt" | "endsAt">,
  now: number,
): RecordStatus<CampaignStatusId> {
  if (Date.parse(campaign.endsAt) <= now) return campaignStatuses.ended;
  if (!campaign.active) return campaignStatuses.off;
  return Date.parse(campaign.startsAt) > now ? campaignStatuses.upcoming : campaignStatuses.running;
}

export function coverageLabel({ scope, targetIds }: Pick<AdminCampaign, "scope" | "targetIds">): string {
  return scope === "ALL" ? campaignScopeLabels.ALL : `${campaignScopeLabels[scope]}: ${targetIds.length}`;
}

export function campaignCsv(rows: readonly AdminCampaign[], now: number): CsvValue[][] {
  return [
    ["Ad (az)", "Ad (ru)", "Ad (en)", "Endirim növü", "Endirim", "Aid olduğu", "Başlayır", "Bitir", "Status"],
    ...rows.map((row) => [
      row.name.az,
      row.name.ru,
      row.name.en,
      discountTypeLabels[row.discountType],
      row.discountValue,
      coverageLabel(row),
      formatDateTime(row.startsAt),
      formatDateTime(row.endsAt),
      campaignStatus(row, now).label,
    ]),
  ];
}

export type AdminPromoCode = {
  id: string;
  code: string;
  note: string;
  userId: string | null;
  customer: { id: string; name: string | null; phone: string } | null;
  discountType: DiscountType;
  discountValue: string;
  maxDiscount: string | null;
  minTotal: string;
  withCampaigns: boolean;
  startsAt: string;
  endsAt: string | null;
  maxUses: number | null;
  maxUsesPerUser: number | null;
  usedCount: number;
  active: boolean;
  createdAt: string;
};

export type PromoCodePayload = Omit<AdminPromoCode, "id" | "customer" | "usedCount" | "createdAt">;

export const promoCodeFormSchema = z
  .object({
    ...discountFields,
    code: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9-]{3,40}$/, "3-40 simvol: latın hərfləri, rəqəm və tire"),
    note: textField(160),
    userId: z.string(),
    customerLabel: z.string(),
    maxDiscount: amountField("999999.99", { positive: true, optional: true }),
    minTotal: amountField("999999.99"),
    withCampaigns: z.boolean(),
    startsAt: dateField,
    endsAt: optionalDate,
    maxUses: wholeNumber(999_999, true),
    maxUsesPerUser: wholeNumber(1000, true),
    active: z.boolean(),
  })
  .refine(percentFits, percentIssue)
  .refine((values) => !values.endsAt || values.endsAt > values.startsAt, periodIssue);

export type PromoCodeFormValues = z.infer<typeof promoCodeFormSchema>;

export function customerLabel(customer: { name: string | null; phone: string | null } | null): string {
  return [customer?.name, customer?.phone].filter(Boolean).join(", ") || "Adsız müştəri";
}

export function promoCodeValues(code: AdminPromoCode | null, now: string): PromoCodeFormValues {
  return {
    code: code?.code ?? "",
    note: code?.note ?? "",
    userId: code?.userId ?? "",
    customerLabel: code?.userId ? customerLabel(code.customer) : "",
    discountType: code?.discountType ?? "PERCENT",
    discountValue: code?.discountValue ?? "",
    maxDiscount: code?.maxDiscount ?? "",
    minTotal: code?.minTotal ?? "0",
    withCampaigns: code?.withCampaigns ?? false,
    startsAt: toBakuInput(code?.startsAt ?? now),
    endsAt: toBakuInput(code?.endsAt),
    maxUses: code?.maxUses ? String(code.maxUses) : "",
    maxUsesPerUser: code ? (code.maxUsesPerUser ? String(code.maxUsesPerUser) : "") : "1",
    active: code?.active ?? true,
  };
}

function optionalCount(value: string): number | null {
  return value ? Number.parseInt(value, 10) : null;
}

export function promoCodePayload(values: PromoCodeFormValues): PromoCodePayload {
  return {
    code: values.code.toUpperCase(),
    note: values.note,
    userId: values.userId || null,
    discountType: values.discountType,
    discountValue: normalizePrice(values.discountValue),
    maxDiscount: values.maxDiscount ? normalizePrice(values.maxDiscount) : null,
    minTotal: normalizePrice(values.minTotal),
    withCampaigns: values.withCampaigns,
    startsAt: fromBakuInput(values.startsAt),
    endsAt: values.endsAt ? fromBakuInput(values.endsAt) : null,
    maxUses: optionalCount(values.maxUses),
    maxUsesPerUser: optionalCount(values.maxUsesPerUser),
    active: values.active,
  };
}

export const promoStatuses = {
  active: { id: "active", label: "İşləyir", tone: "success" },
  upcoming: { id: "upcoming", label: "Hələ başlamayıb", tone: "warning" },
  expired: { id: "expired", label: "Vaxtı bitib", tone: "outline" },
  usedUp: { id: "usedUp", label: "Limiti bitib", tone: "outline" },
  off: { id: "off", label: "Söndürülüb", tone: "neutral" },
} as const satisfies Record<string, RecordStatus<string>>;

export function promoStatus(
  code: Pick<AdminPromoCode, "active" | "startsAt" | "endsAt" | "maxUses" | "usedCount">,
  now: number,
): RecordStatus<keyof typeof promoStatuses> {
  if (!code.active) return promoStatuses.off;
  if (code.endsAt && Date.parse(code.endsAt) <= now) return promoStatuses.expired;
  if (code.maxUses !== null && code.usedCount >= code.maxUses) return promoStatuses.usedUp;
  return Date.parse(code.startsAt) > now ? promoStatuses.upcoming : promoStatuses.active;
}

export type Toggle = "true" | "false";

export const activeOptions: { value: Toggle; label: string }[] = [
  { value: "true", label: "Aktiv" },
  { value: "false", label: "Söndürülüb" },
];

export const personalOptions: { value: Toggle; label: string }[] = [
  { value: "false", label: "Hamı üçün" },
  { value: "true", label: "Şəxsi təkliflər" },
];

export type PromoCodeListArgs = PagedQuery & { active: Toggle | ""; personal: Toggle | "" };

const promoColumns = { code: "code", usedCount: "used", endsAt: "ends", createdAt: "created" };

export function promoCodeParams({ active, personal, ...paged }: PromoCodeListArgs) {
  return {
    ...pagedParams(paged, promoColumns),
    ...(active ? { active } : {}),
    ...(personal ? { personal } : {}),
  };
}

export function usageLabel({ usedCount, maxUses }: Pick<AdminPromoCode, "usedCount" | "maxUses">): string {
  return maxUses === null ? String(usedCount) : `${usedCount} / ${maxUses}`;
}

export function promoCodeCsv(rows: readonly AdminPromoCode[], now: number): CsvValue[][] {
  return [
    [
      "Kod",
      "Qeyd",
      "Müştəri",
      "Endirim növü",
      "Endirim",
      "Ən çox endirim (AZN)",
      "Ən az səbət (AZN)",
      "Kampaniya ilə birlikdə",
      "Başlayır",
      "Bitir",
      "İşlədilib",
      "Limit",
      "Bir müştəri üçün limit",
      "Status",
      "Yaradılıb",
    ],
    ...rows.map((row) => [
      row.code,
      row.note,
      row.userId ? customerLabel(row.customer) : "",
      discountTypeLabels[row.discountType],
      row.discountValue,
      row.maxDiscount,
      row.minTotal,
      row.withCampaigns ? "Bəli" : "Xeyr",
      formatDateTime(row.startsAt),
      row.endsAt ? formatDateTime(row.endsAt) : "",
      row.usedCount,
      row.maxUses,
      row.maxUsesPerUser,
      promoStatus(row, now).label,
      formatDateTime(row.createdAt),
    ]),
  ];
}

export type AdminCertificate = {
  id: string;
  ending: string;
  amount: string;
  balance: string;
  expiresAt: string | null;
  active: boolean;
  note: string;
  purchased: boolean;
  createdAt: string;
};

export type AdminCertificateEntry = {
  amount: string;
  balanceAfter: string;
  userId: string | null;
  orderId: string | null;
  createdAt: string;
};

export type CertificatePayload = {
  requestId: string;
  amount: string;
  expiresAt: string | null;
  note: string;
};

export type IssuedCertificate = { code: string; certificate: AdminCertificate };

const futureDate = optionalDate.refine(
  (value) => value === "" || !isBakuInput(value) || Date.parse(fromBakuInput(value)) > Date.now(),
  "Gələcək vaxt seçin",
);

export const certificateFormSchema = z.object({
  amount: amountField("99999.99", { positive: true }),
  expiresAt: futureDate,
  note: textField(300),
});

export type CertificateFormValues = z.infer<typeof certificateFormSchema>;

export function certificatePayload(values: CertificateFormValues, requestId: string): CertificatePayload {
  return {
    requestId,
    amount: normalizePrice(values.amount),
    expiresAt: values.expiresAt ? fromBakuInput(values.expiresAt) : null,
    note: values.note,
  };
}

export function certificateExpirySchema({ purchased, expiresAt }: Pick<AdminCertificate, "purchased" | "expiresAt">) {
  const earliest = purchased ? toBakuInput(expiresAt) : "";
  return z.object({
    expiresAt: futureDate.refine(
      (value) => value === "" || value >= earliest,
      "Alınmış sertifikatın müddətini qısaltmaq olmaz",
    ),
  });
}

export function certificateExpiryEditable(
  { purchased, expiresAt }: Pick<AdminCertificate, "purchased" | "expiresAt">,
): boolean {
  return !purchased || expiresAt !== null;
}

export const certificateStatuses = {
  active: { id: "active", label: "İşləyir", tone: "success" },
  empty: { id: "empty", label: "Balansı bitib", tone: "outline" },
  expired: { id: "expired", label: "Vaxtı bitib", tone: "outline" },
  off: { id: "off", label: "Söndürülüb", tone: "neutral" },
} as const satisfies Record<string, RecordStatus<string>>;

export function certificateStatus(
  certificate: Pick<AdminCertificate, "active" | "expiresAt" | "balance">,
  now: number,
): RecordStatus<keyof typeof certificateStatuses> {
  if (!certificate.active) return certificateStatuses.off;
  if (certificate.expiresAt && Date.parse(certificate.expiresAt) <= now) return certificateStatuses.expired;
  return toQepik(certificate.balance) === BigInt(0) ? certificateStatuses.empty : certificateStatuses.active;
}

export function certificateEntryLabel({
  amount,
  orderId,
}: Pick<AdminCertificateEntry, "amount" | "orderId">): string {
  if (!orderId) return amount.startsWith("-") ? "Karta qaytarılıb" : "Yaradılıb";
  return amount.startsWith("-") ? "Sifariş ödənilib" : "Sifarişdən qayıdıb";
}

export const certificateSourceOptions = [
  { value: "true", label: "Onlayn alınıb" },
  { value: "false", label: "Əməkdaş yaradıb" },
] as const;

export function certificateSource({ purchased }: Pick<AdminCertificate, "purchased">): string {
  return certificateSourceOptions[purchased ? 0 : 1].label;
}

export type CertificateListArgs = PagedQuery & { active: Toggle | ""; purchased: Toggle | "" };

const certificateColumns = {
  amount: "amount",
  balance: "balance",
  expiresAt: "expires",
  createdAt: "created",
};

export function certificateParams({ active, purchased, ...paged }: CertificateListArgs) {
  return {
    ...pagedParams(paged, certificateColumns),
    ...(active ? { active } : {}),
    ...(purchased ? { purchased } : {}),
  };
}

export function certificateCsv(rows: readonly AdminCertificate[], now: number): CsvValue[][] {
  return [
    ["Kodun sonu", "Məbləğ (AZN)", "Qalıq (AZN)", "Son vaxt", "Mənbə", "Qeyd", "Status", "Yaradılıb"],
    ...rows.map((row) => [
      row.ending,
      row.amount,
      row.balance,
      row.expiresAt ? formatDateTime(row.expiresAt) : "",
      certificateSource(row),
      row.note,
      certificateStatus(row, now).label,
      formatDateTime(row.createdAt),
    ]),
  ];
}
