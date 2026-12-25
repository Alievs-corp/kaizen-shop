"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { currentUser, endSession } from "@/components/store/session-store";
import { request, statusOf } from "@/lib/backend";

type Loaded<Status> = { userId: string; status: Status };

export function useOwnStatus<Status>(path: string, userId: string | undefined) {
  const [loaded, setLoaded] = useState<Loaded<Status> | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const changes = useRef(0);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    const seen = changes.current;
    const isCurrent = () => active && seen === changes.current;
    request<Status>(path).then(
      (status) => {
        if (!isCurrent()) return;
        setLoaded({ userId, status });
        setFailed(false);
      },
      (error: unknown) => {
        if (!isCurrent()) return;
        if (statusOf(error) === 401) endSession();
        else setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [path, userId, attempt]);

  const change = useCallback((status: Status) => {
    const user = currentUser();
    if (!user) return;
    changes.current += 1;
    setLoaded({ userId: user.id, status });
    setFailed(false);
  }, []);

  const reload = useCallback(() => {
    setFailed(false);
    setAttempt((value) => value + 1);
  }, []);

  return { status: userId && loaded?.userId === userId ? loaded.status : null, failed, change, reload };
}
