import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { User } from "@/lib/api/types";
import { noOffers } from "@/lib/cart-offers";

import { setCartOffers } from "./cart-store";
import { completeSignIn, endSession } from "./session-store";

const person: User = {
  id: "a",
  name: null,
  phone: "+994501112233",
  role: "CUSTOMER",
  locale: "az",
  permissions: [],
};

describe("cart offers", () => {
  const stored = new Map<string, string>();
  const saved = () => JSON.parse(stored.get("kz_cart_offers") ?? "null") as unknown;

  beforeAll(() => {
    vi.stubGlobal("window", {
      sessionStorage: {
        getItem: (key: string) => stored.get(key) ?? null,
        setItem: (key: string, value: string) => void stored.set(key, value),
      },
    });
  });

  afterAll(() => vi.unstubAllGlobals());

  it("keeps the codes of a guest who signs in and drops them when the person leaves", () => {
    endSession();
    setCartOffers({ promoCode: "KAIZEN" });
    setCartOffers({ bonuses: "5" });
    completeSignIn(person);
    expect(saved()).toEqual({ promoCode: "KAIZEN", bonuses: "5", certificateCode: "" });

    endSession();
    expect(saved()).toEqual(noOffers);
  });
});
