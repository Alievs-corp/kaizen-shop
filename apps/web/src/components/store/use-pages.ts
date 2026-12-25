"use client";

import { useLocale } from "next-intl";
import { useCallback, useEffect, useState } from "react";

import { endSession } from "@/components/store/session-store";
import type { Page } from "@/lib/api/types";
import { request, statusOf } from "@/lib/backend";

type Loaded<Item> = { items: Item[]; next: number | null };

function join<Item extends { id: string }>(items: Item[], page: Page<Item>): Loaded<Item> {
  const known = new Set(items.map((item) => item.id));
  return {
    items: [...items, ...page.content.filter((item) => !known.has(item.id))],
    next: page.page + 1 < page.totalPages ? page.page + 1 : null,
  };
}

export function usePages<Item extends { id: string }>(path: string, size: number, initial: Page<Item> | null) {
  const locale = useLocale();
  const [loaded, setLoaded] = useState<Loaded<Item> | null>(() => initial && join([], initial));
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const ready = initial !== null;

  const load = useCallback(
    (page: number) => request<Page<Item>>(`/api/backend/${path}?page=${page}&size=${size}`, { locale }),
    [path, size, locale],
  );

  useEffect(() => {
    if (ready && attempt === 0) return;
    let active = true;
    load(0).then(
      (page) => {
        if (!active) return;
        setLoaded(join([], page));
        setFailed(false);
      },
      (error: unknown) => {
        if (!active) return;
        setFailed(true);
        if (statusOf(error) === 401) endSession();
      },
    );
    return () => {
      active = false;
    };
  }, [load, ready, attempt]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  async function more() {
    if (!loaded || loaded.next === null || busy) return;
    setBusy(true);
    try {
      const page = await load(loaded.next);
      setLoaded((current) => join(current?.items ?? [], page));
      setFailed(false);
    } catch (error) {
      setFailed(true);
      if (statusOf(error) === 401) endSession();
    } finally {
      setBusy(false);
    }
  }

  return {
    items: loaded?.items ?? null,
    hasMore: loaded !== null && loaded.next !== null,
    failed,
    busy,
    more,
    reload,
  };
}
