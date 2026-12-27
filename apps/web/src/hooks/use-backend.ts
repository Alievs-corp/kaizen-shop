import { useLocale } from "next-intl";
import { useCallback, useEffect, useState } from "react";

import { backend, statusOf } from "@/lib/api/browser";

export type Loaded<T> = {
  data: T | null;
  failure: number | null;
  loading: boolean;
  reload: () => void;
};

export function useBackend<T>(path: string, refreshEvery: number | ((data: T) => number) = 0): Loaded<T> {
  const locale = useLocale();
  const [state, setState] = useState<{ data: T | null; failure: number | null }>({ data: null, failure: null });
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    let timer: number | undefined;
    let started = false;
    let latest: T | null = null;

    async function load() {
      if (!started || document.visibilityState === "visible") {
        started = true;
        try {
          const data = await backend<T>(path, { locale, signal: controller.signal });
          latest = data;
          if (!controller.signal.aborted) setState({ data, failure: null });
        } catch (error) {
          if (controller.signal.aborted) return;
          setState((previous) => ({ data: previous.data, failure: statusOf(error) }));
          if (statusOf(error) === 401) return;
        }
      }
      const wait =
        typeof refreshEvery === "number" ? refreshEvery : latest === null ? 0 : refreshEvery(latest);
      if (wait > 0 && !controller.signal.aborted) timer = window.setTimeout(load, wait);
    }

    void load();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [path, locale, refreshEvery, attempt]);

  return { ...state, loading: state.data === null && state.failure === null, reload };
}
