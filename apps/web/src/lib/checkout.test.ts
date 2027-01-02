import { describe, expect, it } from "vitest";

import type { Address, OrderPreview } from "@/lib/api/types";
import {
  checkoutValues,
  checkStep,
  createRequestIds,
  orderBody,
  orderRefusal,
  previewBody,
  withFulfilment,
} from "@/lib/checkout";

const values = { ...checkoutValues({ name: "Aysel Nümunə", phone: "+994501112233" }) };
const offers = { promoCode: "DEMO5", bonuses: "50", certificateCode: "OLD" };
const preview = {
  quote: {
    lines: [
      { variantId: "a", quantity: 2 },
      { variantId: "gone", quantity: 0 },
    ],
    promo: { problem: null, discount: "5.00" },
    bonuses: { used: "25.00" },
    certificate: { problem: "EXPIRED", used: "0.00" },
  },
  deliveryFee: "5.00",
  total: "42.00",
} as unknown as OrderPreview;

describe("withFulfilment", () => {
  const home = { city: "Bakı", line: "Nizami 24", note: null, isDefault: false } as Address;
  const work = { city: "Gəncə", line: "Atatürk 3", note: "2-ci mərtəbə", isDefault: true } as Address;

  it("fills an empty delivery with the default address", () => {
    expect(withFulfilment(values, "DELIVERY", [home, work])).toMatchObject({
      fulfilment: "DELIVERY",
      city: "Gəncə",
      line: "Atatürk 3",
      note: "2-ci mərtəbə",
    });
    expect(withFulfilment(values, "DELIVERY", []).line).toBe("");
  });

  it("keeps what was typed and leaves pickup alone", () => {
    expect(withFulfilment({ ...values, line: "Nizami 1" }, "DELIVERY", [work]).line).toBe("Nizami 1");
    expect(withFulfilment(values, "PICKUP", [work]).line).toBe("");
  });
});

describe("checkStep", () => {
  it("asks for the contact first", () => {
    expect(checkStep("contact", values)).toEqual({});
    expect(checkStep("contact", { ...values, contactName: " ", contactPhone: "12" })).toEqual({
      contactName: "missing",
      contactPhone: "phoneInvalid",
    });
  });

  it("asks only for what the chosen method needs", () => {
    expect(checkStep("delivery", values)).toEqual({ branchId: "branchMissing" });
    expect(checkStep("delivery", { ...values, fulfilment: "DELIVERY", city: "Bakı" })).toEqual({
      zoneId: "zoneMissing",
      line: "missing",
    });
  });
});

describe("previewBody", () => {
  it("sends the zone only for delivery", () => {
    const chosen = { ...values, zoneId: "z" };
    expect(previewBody([], offers, chosen).zoneId).toBeNull();
    expect(previewBody([], offers, { ...chosen, fulfilment: "DELIVERY" }).zoneId).toBe("z");
  });
});

describe("orderBody", () => {
  it("orders what the preview showed and leaves out offers that did not apply", () => {
    const body = orderBody(preview, offers, { ...values, branchId: "b", zoneId: "z" });
    expect(body).toMatchObject({
      items: [{ variantId: "a", quantity: 2 }],
      promoCode: "DEMO5",
      bonuses: "25.00",
      branchId: "b",
      expectedTotal: "42.00",
    });
    expect(body).not.toHaveProperty("delivery");
    expect(JSON.stringify(body)).not.toContain("OLD");
  });
});

describe("createRequestIds", () => {
  it("repeats the id of an unchanged order and renews it after a change", () => {
    let count = 0;
    const idFor = createRequestIds(() => `id-${++count}`);
    const body = orderBody(preview, offers, { ...values, branchId: "b" });
    expect(idFor(body)).toBe("id-1");
    expect(idFor({ ...body })).toBe("id-1");
    expect(idFor({ ...body, expectedTotal: "43.00" })).toBe("id-2");
  });
});

describe("orderRefusal", () => {
  it("tells the reasons of a conflict apart", () => {
    expect(orderRefusal(409, "Pay for or cancel an earlier order first", {}).kind).toBe("unpaid");
    expect(orderRefusal(409, "The price has changed, check the order again", {}).kind).toBe("changed");
    expect(orderRefusal(401, "", {}).kind).toBe("signedOut");
    expect(orderRefusal(503, "", {}).kind).toBe("failed");
  });

  it("leads back to the step with the refused field", () => {
    expect(orderRefusal(400, "", { "delivery.zoneId": "Unknown" })).toEqual({
      kind: "invalid",
      step: "delivery",
      errors: { zoneId: "zoneMissing" },
    });
    expect(orderRefusal(400, "", { promoCode: "Used" }).kind).toBe("offerRefused");
    expect(orderRefusal(400, "", { toString: "x" }).kind).toBe("failed");
  });
});
