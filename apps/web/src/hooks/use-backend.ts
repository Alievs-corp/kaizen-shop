import { useLocale } from "next-intl";
import { useCallback, useEffect, useState } from "react";

import { backend, statusOf } from "@/lib/api/browser";

export type Loaded<T> = {
  data: T | null;
  failure: number | null;
  loading: boolean;
  reload: () => void;
};

export function useBackend<T>(path: string, refreshEvery = 0): Loaded<T> {
  const locale = useLocale();
  const [state, setState] = useState<{ data: T | null; failure: number | null }>({ data: null, failure: null });
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    let timer: number | undefined;
    let started = false;

    async function load() {
      if (!started || document.visibilityState === "visible") {
        started = true;
        try {
          const data = await backend<T>(path, { locale, signal: controller.signal });
          if (!controller.signal.aborted) setState({ data, failure: null });
        } catch (error) {
          if (controller.signal.aborted) return;
          setState((previous) => ({ data: previous.data, failure: statusOf(error) }));
          if (statusOf(error) === 401) return;
        }
      }
      if (refreshEvery > 0 && !controller.signal.aborted) timer = window.setTimeout(load, refreshEvery);
    }

    void load();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [path, locale, refreshEvery, attempt]);

  return { ...state, loading: state.data === null && state.failure === null, reload };
}
