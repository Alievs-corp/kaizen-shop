"use client";

import { useLocale } from "next-intl";
import { useCallback, useEffect, useState } from "react";

import type { OwnReview, Page } from "@/lib/api/types";
import { request } from "@/lib/backend";
import { findOwnReview } from "@/lib/reviews";

type Loaded = { userId: string; review: OwnReview | null };

export function useOwnReview(slug: string, userId: string | undefined) {
  const locale = useLocale();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    findOwnReview(slug, (page, size) =>
      request<Page<OwnReview>>(`/api/backend/reviews/mine?page=${page}&size=${size}`, { locale }),
    ).then(
      (review) => {
        if (!active) return;
        setLoaded({ userId, review });
        setFailed(false);
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [slug, userId, locale, attempt]);

  return {
    review: loaded?.review ?? null,
    known: userId === undefined || loaded?.userId === userId,
    failed,
    change: (review: OwnReview | null) => {
      if (userId) setLoaded({ userId, review });
    },
    reload: useCallback(() => setAttempt((value) => value + 1), []),
  };
}
