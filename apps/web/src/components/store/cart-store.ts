"use client";

import { useSyncExternalStore } from "react";

import { onPersonChange } from "@/components/store/session-store";
import type { CartItemInput } from "@/lib/api/types";
import { noOffers, parseOffers, type CartOffers } from "@/lib/cart-offers";

const storageKey = "kz_cart";
const offersKey = "kz_cart_offers";
const maxQuantity = 99;
const empty: CartItemInput[] = [];
const listeners = new Set<() => void>();

let cache: CartItemInput[] | null = null;
let offersCache: CartOffers | null = null;

function isItem(value: unknown): value is CartItemInput {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return typeof item.variantId === "string" && typeof item.quantity === "number" && item.quantity > 0;
}

function load(): CartItemInput[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(storageKey) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isItem) : empty;
  } catch {
    return empty;
  }
}

function snapshot() {
  cache ??= load();
  return cache;
}

function write(items: CartItemInput[]) {
  cache = items;
  window.localStorage.setItem(storageKey, JSON.stringify(items));
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  function sync(event: StorageEvent) {
    if (event.key !== storageKey) return;
    cache = null;
    listener();
  }
  listeners.add(listener);
  window.addEventListener("storage", sync);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", sync);
  };
}

export function addToCart(variantId: string, quantity: number) {
  const items = snapshot();
  const existing = items.find((item) => item.variantId === variantId);
  const next = existing
    ? items.map((item) =>
        item.variantId === variantId
          ? { variantId, quantity: Math.min(item.quantity + quantity, maxQuantity) }
          : item,
      )
    : [...items, { variantId, quantity: Math.min(quantity, maxQuantity) }];
  write(next);
}

export function setQuantity(variantId: string, quantity: number) {
  const items = snapshot();
  write(
    quantity <= 0
      ? items.filter((item) => item.variantId !== variantId)
      : items.map((item) =>
          item.variantId === variantId ? { variantId, quantity: Math.min(quantity, maxQuantity) } : item,
        ),
  );
}

export function keepOnly(variantIds: string[]) {
  const items = snapshot();
  const next = items.filter((item) => variantIds.includes(item.variantId));
  if (next.length !== items.length) write(next);
}

export function useCart() {
  return useSyncExternalStore(subscribe, snapshot, () => empty);
}

export function useCartCount() {
  return useCart().reduce((total, item) => total + item.quantity, 0);
}

function offersSnapshot() {
  offersCache ??= parseOffers(window.sessionStorage.getItem(offersKey));
  return offersCache;
}

export function setCartOffers(change: Partial<CartOffers>) {
  offersCache = { ...offersSnapshot(), ...change };
  window.sessionStorage.setItem(offersKey, JSON.stringify(offersCache));
  for (const listener of listeners) listener();
}

export function clearCartOffers() {
  setCartOffers(noOffers);
}

export function useCartOffers() {
  return useSyncExternalStore(subscribe, offersSnapshot, () => noOffers);
}

onPersonChange((previous) => {
  if (previous) clearCartOffers();
});
