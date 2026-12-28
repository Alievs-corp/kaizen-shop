import { describe, expect, it } from "vitest";

import {
  campaignFormSchema,
  campaignPayload,
  campaignStatus,
  campaignValues,
  certificateEntryLabel,
  certificateExpiryEditable,
  certificateExpirySchema,
  certificateFormSchema,
  certificateParams,
  certificatePayload,
  certificateStatus,
  missingTargets,
  promoCodeFormSchema,
  promoCodeParams,
  promoCodePayload,
  promoCodeValues,
  promoStatus,
  type AdminCampaign,
  type AdminPromoCode,
  type CampaignFormValues,
  type PromoCodeFormValues,
} from "./promotions";

const campaign: AdminCampaign = {
  id: "campaign",
  name: { az: "Yay endirimi", ru: null, en: null },
  discountType: "PERCENT",
  discountValue: "15.00",
  scope: "CATEGORY",
  targetIds: ["figures"],
  startsAt: "2026-06-01T08:00:00Z",
  endsAt: "2026-06-30T20:00:00Z",
  active: true,
};

const code: AdminPromoCode = {
  id: "code",
  code: "YAY-10",
  note: "",
  userId: null,
  customer: null,
  discountType: "AMOUNT",
  discountValue: "10.00",
  maxDiscount: null,
  minTotal: "50.00",
  withCampaigns: false,
  startsAt: "2026-06-01T08:00:00Z",
  endsAt: null,
  maxUses: null,
  maxUsesPerUser: 1,
  usedCount: 0,
  active: true,
  createdAt: "2026-05-01T08:00:00Z",
};

const june = Date.parse("2026-06-15T00:00:00Z");
const day = 86_400_000;

function campaignProblems(change: Partial<CampaignFormValues>) {
  const result = campaignFormSchema.safeParse({ ...campaignValues(campaign), ...change });
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
}

function codeProblems(change: Partial<PromoCodeFormValues>) {
  const result = promoCodeFormSchema.safeParse({ ...promoCodeValues(code, code.startsAt), ...change });
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
}

describe("campaign form", () => {
  it("keeps the saved values and the instant of both dates", () => {
    const body = campaignPayload(campaignFormSchema.parse(campaignValues(campaign)));
    expect(body).toMatchObject({
      discountValue: "15.00",
      scope: "CATEGORY",
      targetIds: ["figures"],
      active: true,
    });
    expect(Date.parse(body.startsAt)).toBe(Date.parse(campaign.startsAt));
    expect(Date.parse(body.endsAt)).toBe(Date.parse(campaign.endsAt));
  });

  it("sends only the targets of the chosen scope", () => {
    const values = campaignValues(campaign);
    expect(campaignPayload({ ...values, scope: "ALL" }).targetIds).toEqual([]);
    const targetIds = { ...values.targetIds, PRODUCT: ["naruto"] };
    expect(campaignPayload({ ...values, scope: "PRODUCT", targetIds }).targetIds).toEqual(["naruto"]);
  });

  it("limits a percentage to 100 but not an amount", () => {
    expect(campaignProblems({ discountValue: "100.01" })).toEqual(["discountValue"]);
    expect(campaignProblems({ discountValue: "100.01", discountType: "AMOUNT" })).toEqual([]);
    expect(campaignProblems({ discountValue: "0" })).toEqual(["discountValue"]);
  });

  it("wants targets and an end after the start", () => {
    expect(campaignProblems({ scope: "PRODUCT" })).toEqual(["targetIds"]);
    expect(campaignProblems({ endsAt: campaignValues(campaign).startsAt })).toEqual(["endsAt"]);
  });

  it("finds chosen targets that were deleted", () => {
    expect(missingTargets(["figures", "gone"], [{ value: "figures" }, { value: "books" }])).toEqual(["gone"]);
  });

  it("names the state of a campaign", () => {
    expect(campaignStatus(campaign, june).id).toBe("running");
    expect(campaignStatus(campaign, june - 30 * day).id).toBe("upcoming");
    expect(campaignStatus(campaign, june + 30 * day).id).toBe("ended");
    expect(campaignStatus({ ...campaign, active: false }, june).id).toBe("off");
  });
});

describe("promo code form", () => {
  it("turns empty optional fields into null", () => {
    const body = promoCodePayload(promoCodeFormSchema.parse(promoCodeValues(code, code.startsAt)));
    expect(body).toMatchObject({
      userId: null,
      maxDiscount: null,
      endsAt: null,
      maxUses: null,
      maxUsesPerUser: 1,
    });
  });

  it("stores the code in upper case and the limits as numbers", () => {
    const values = {
      ...promoCodeValues(code, code.startsAt),
      code: "yay-10",
      maxUses: "250",
      userId: "aysel",
    };
    expect(promoCodePayload(values)).toMatchObject({ code: "YAY-10", maxUses: 250, userId: "aysel" });
  });

  it("starts a new code now, once per customer", () => {
    expect(promoCodeValues(null, code.startsAt)).toMatchObject({
      startsAt: promoCodeValues(code, "").startsAt,
      maxUsesPerUser: "1",
      active: true,
    });
  });

  it("checks the code, the limits and the period", () => {
    expect(codeProblems({ code: "yə" })).toEqual(["code"]);
    expect(codeProblems({ maxUsesPerUser: "1001" })).toEqual(["maxUsesPerUser"]);
    expect(codeProblems({ minTotal: "" })).toEqual(["minTotal"]);
    expect(codeProblems({ endsAt: "2026-01-01T00:00" })).toEqual(["endsAt"]);
  });

  it("names the state of a code", () => {
    expect(promoStatus(code, june).id).toBe("active");
    expect(promoStatus({ ...code, maxUses: 3, usedCount: 3 }, june).id).toBe("usedUp");
    expect(promoStatus({ ...code, endsAt: code.startsAt }, june).id).toBe("expired");
    expect(promoStatus(code, june - 30 * day).id).toBe("upcoming");
    expect(promoStatus({ ...code, active: false }, june).id).toBe("off");
  });

  it("sends only the filters that are set", () => {
    const page = { page: 1, size: 20 };
    expect(promoCodeParams({ q: "", active: "", personal: "", sort: null, ...page })).toEqual(page);
    expect(
      promoCodeParams({
        q: "yay",
        active: "false",
        personal: "true",
        sort: { id: "endsAt", desc: false },
        ...page,
      }),
    ).toEqual({ ...page, q: "yay", active: "false", personal: "true", sort: "ends_asc" });
  });
});

describe("gift certificates", () => {
  it("wants a positive amount and a future date", () => {
    const valid = { amount: "50", expiresAt: "", note: "" };
    expect(certificateFormSchema.safeParse(valid).success).toBe(true);
    expect(certificateFormSchema.safeParse({ ...valid, amount: "0" }).success).toBe(false);
    expect(certificateFormSchema.safeParse({ ...valid, amount: "100000" }).success).toBe(false);
    expect(certificateFormSchema.safeParse({ ...valid, expiresAt: "2020-01-01T00:00" }).success).toBe(false);
  });

  it("sends no expiry as null", () => {
    expect(certificatePayload({ amount: "50,00", expiresAt: "", note: "" }, "request")).toEqual({
      requestId: "request",
      amount: "50.00",
      expiresAt: null,
      note: "",
    });
  });

  it("shortens only what staff issued", () => {
    const expiresAt = "2090-06-01T08:00:00Z";
    const parse = (purchased: boolean, value: string) =>
      certificateExpirySchema({ purchased, expiresAt }).safeParse({ expiresAt: value }).success;
    expect(parse(false, "2090-05-01T12:00")).toBe(true);
    expect(parse(false, "2020-01-01T00:00")).toBe(false);
    expect(parse(true, "2090-05-01T12:00")).toBe(false);
    expect(parse(true, "2090-06-01T12:00")).toBe(true);
    expect(parse(true, "2090-07-01T12:00")).toBe(true);
    expect(parse(true, "")).toBe(true);
    expect(certificateExpiryEditable({ purchased: true, expiresAt: null })).toBe(false);
    expect(certificateExpiryEditable({ purchased: true, expiresAt })).toBe(true);
    expect(certificateExpiryEditable({ purchased: false, expiresAt: null })).toBe(true);
  });

  it("names the state and the movements", () => {
    const certificate = { active: true, expiresAt: null, balance: "20.00" };
    expect(certificateStatus(certificate, june).id).toBe("active");
    expect(certificateStatus({ ...certificate, balance: "0.00" }, june).id).toBe("empty");
    expect(certificateStatus({ ...certificate, expiresAt: "2026-06-01T00:00:00Z" }, june).id).toBe("expired");
    expect(certificateStatus({ ...certificate, active: false }, june).id).toBe("off");
    expect(certificateEntryLabel({ amount: "50.00", orderId: null })).toBe("Yaradılıb");
    expect(certificateEntryLabel({ amount: "-5.00", orderId: "order" })).toBe("Sifariş ödənilib");
    expect(certificateEntryLabel({ amount: "-50.00", orderId: null })).toBe("Karta qaytarılıb");
  });

  it("maps the expiry column to the API sort", () => {
    const args = { q: "", active: "" as const, purchased: "" as const, sort: { id: "expiresAt", desc: true }, page: 0, size: 20 };
    expect(certificateParams(args)).toEqual({ page: 0, size: 20, sort: "expires_desc" });
    expect(certificateParams({ ...args, purchased: "true" })).toMatchObject({ purchased: "true" });
  });
});
