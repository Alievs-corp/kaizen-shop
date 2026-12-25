"use client";

import { useSyncExternalStore } from "react";

const storageKey = "kz_opened_boxes";
const empty: string[] = [];
const listeners = new Set<() => void>();

let cache: string[] | null = null;

function load(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(storageKey) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : empty;
  } catch {
    return empty;
  }
}

function snapshot() {
  cache ??= load();
  return cache;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function markBoxOpened(id: string) {
  const opened = snapshot();
  if (opened.includes(id)) return;
  cache = [...opened, id];
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(cache));
  } finally {
    for (const listener of listeners) listener();
  }
}

export function useOpenedBoxes() {
  return useSyncExternalStore(subscribe, snapshot, () => empty);
}
