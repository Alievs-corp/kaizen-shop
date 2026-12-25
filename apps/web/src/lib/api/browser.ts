import type { ApiEnvelope } from "./types";

export class BackendError extends Error {
  constructor(readonly status: number) {
    super(`Backend answered ${status}`);
  }
}

type Options = { method?: "GET" | "POST" | "PUT"; body?: unknown; locale: string; signal?: AbortSignal };

export async function backend<T>(path: string, { method = "GET", body, locale, signal }: Options): Promise<T> {
  const response = await fetch(`/api/backend${path}`, {
    method,
    headers: {
      "Accept-Language": locale,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });
  const envelope = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!response.ok || !envelope?.success) throw new BackendError(response.status);
  return envelope.data;
}

export function statusOf(error: unknown): number {
  return error instanceof BackendError ? error.status : 0;
}
