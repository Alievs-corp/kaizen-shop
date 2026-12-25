"use client";

import { useSyncExternalStore } from "react";

import type { ApiEnvelope, User } from "@/lib/api/types";
import {
  maxFavourites,
  noFavourites,
  parseFavourites,
  withFavourite,
  withPending,
  type FavouriteList,
} from "@/lib/favourites";

const storageKey = "kz_favourites";
const listeners = new Set<() => void>();
const pending = new Map<string, boolean>();

export type FavouriteNotice = "failed" | "full" | null;

let cache: FavouriteList | null = null;
let notice: FavouriteNotice = null;
let queue: Promise<void> = Promise.resolve();

class RequestError extends Error {
  constructor(readonly status: number) {
    super(`Request failed with ${status}`);
  }
}

function emit() {
  for (const listener of listeners) listener();
}

function snapshot(): FavouriteList {
  if (cache) return cache;
  try {
    cache = parseFavourites(window.localStorage.getItem(storageKey));
  } catch {
    cache = noFavourites;
  }
  return cache;
}

function write(list: FavouriteList) {
  cache = list;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(list));
  } catch {
    notice = "failed";
  }
  emit();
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

async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(path, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const envelope = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!response.ok || !envelope?.success) throw new RequestError(response.status);
  return envelope.data;
}

function enqueue(task: () => Promise<void>) {
  queue = queue.then(task);
  return queue;
}

export function showFavouriteNotice(next: FavouriteNotice) {
  notice = next;
  emit();
}

async function pull() {
  try {
    const user = await request<User | null>("/api/session");
    const { owner, ids } = snapshot();
    if (!user) {
      if (owner) write({ owner: null, ids: withPending([], pending) });
      return;
    }
    const saved = owner
      ? await request<string[]>("/api/backend/favourites")
      : await request<string[]>("/api/backend/favourites/merge", "POST", { productIds: ids });
    write({ owner: user.id, ids: withPending(saved, pending) });
  } catch {
    emit();
  }
}

export function syncFavourites() {
  return enqueue(pull);
}

async function push(id: string, wanted: boolean) {
  if (snapshot().owner) {
    try {
      await request(`/api/backend/favourites/${id}`, wanted ? "PUT" : "DELETE");
    } catch (error) {
      if (pending.get(id) === wanted) {
        const { owner, ids } = snapshot();
        write({ owner, ids: withFavourite(ids, id, !wanted) });
        showFavouriteNotice(error instanceof RequestError && error.status === 409 ? "full" : "failed");
      }
    }
  }
  if (pending.get(id) === wanted) pending.delete(id);
}

export function setFavourite(id: string, wanted: boolean) {
  const { owner, ids } = snapshot();
  if (wanted && !ids.includes(id) && ids.length >= maxFavourites) {
    showFavouriteNotice("full");
    return;
  }
  notice = null;
  pending.set(id, wanted);
  write({ owner, ids: withFavourite(ids, id, wanted) });
  void enqueue(() => push(id, wanted));
}

export function useFavourites(): string[] {
  return useSyncExternalStore(subscribe, snapshot, () => noFavourites).ids;
}

export function useFavouriteNotice(): FavouriteNotice {
  return useSyncExternalStore(
    subscribe,
    () => notice,
    () => null,
  );
}
