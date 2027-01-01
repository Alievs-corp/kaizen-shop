"use client";

import { useSyncExternalStore } from "react";

import { darkQuery, resolveTheme, themeKey, type Theme } from "@/lib/theme";

const listeners = new Set<() => void>();
let chosen: Theme | null = null;

function stored() {
  try {
    return window.localStorage.getItem(themeKey);
  } catch {
    return null;
  }
}

function current(): Theme {
  return chosen ?? resolveTheme(stored(), window.matchMedia(darkQuery).matches);
}

function notify() {
  for (const listener of listeners) listener();
}

function onStorage(event: StorageEvent) {
  if (event.key !== themeKey && event.key !== null) return;
  chosen = null;
  notify();
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    window.addEventListener("storage", onStorage);
    window.matchMedia(darkQuery).addEventListener("change", notify);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    window.removeEventListener("storage", onStorage);
    window.matchMedia(darkQuery).removeEventListener("change", notify);
  };
}

export function useTheme() {
  return useSyncExternalStore<Theme>(subscribe, current, () => "light");
}

export function toggleTheme() {
  chosen = current() === "dark" ? "light" : "dark";
  try {
    window.localStorage.setItem(themeKey, chosen);
  } catch {}
  notify();
}
