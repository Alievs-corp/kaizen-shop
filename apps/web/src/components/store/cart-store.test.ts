import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { User } from "@/lib/api/types";
import { noOffers, type CartOffers } from "@/lib/cart-offers";

function person(id: string): User {
  return { id, name: null, phone: "+994501112233", email: null, role: "CUSTOMER", locale: "az", permissions: [] };
}

const kaizen: CartOffers = { promoCode: "KAIZEN", bonuses: "5", certificateCode: "" };

describe("cart offers", () => {
  const stored = new Map<string, string>();
  const saved = () => JSON.parse(stored.get("kz_cart_offers") ?? "null") as unknown;

  async function openPage() {
    vi.resetModules();
    const cart = await import("./cart-store");
    const session = await import("./session-store");
    return { ...cart, ...session };
  }

  beforeEach(() => {
    stored.clear();
    vi.stubGlobal("window", {
      sessionStorage: {
        getItem: (key: string) => stored.get(key) ?? null,
        setItem: (key: string, value: string) => void stored.set(key, value),
      },
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it("keeps the codes of a guest who signs in and drops them when the person leaves", async () => {
    const page = await openPage();
    page.endSession();
    page.setCartOffers({ promoCode: "KAIZEN" });
    page.setCartOffers({ bonuses: "5" });
    page.completeSignIn(person("a"));
    expect(saved()).toEqual({ owner: "a", offers: kaizen });

    page.endSession();
    expect(saved()).toEqual({ owner: null, offers: noOffers });
  });

  it.each([
    ["the same person", "a", "a", kaizen],
    ["a guest", null, null, kaizen],
    ["a guest who has signed in", null, "a", kaizen],
    ["another person", "a", "b", noOffers],
    ["nobody after a sign-out elsewhere", "a", null, noOffers],
  ])("after a reload for %s", async (_case, before, after, expected) => {
    const first = await openPage();
    if (before) first.completeSignIn(person(before));
    else first.endSession();
    first.setCartOffers(kaizen);

    const second = await openPage();
    if (after) second.completeSignIn(person(after));
    else second.endSession();
    expect(saved()).toEqual({ owner: after, offers: expected });
  });
});
