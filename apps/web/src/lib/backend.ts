import type { ApiEnvelope } from "@/lib/api/types";

const defaultTimeout = 20_000;

export class RequestError extends Error {
  constructor(
    readonly status: number,
    readonly fields: Record<string, string> = {},
    readonly reason = "",
  ) {
    super(`Request failed with ${status}`);
  }
}

type Options = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  locale?: string;
  timeout?: number;
};

function readFields(data: unknown): Record<string, string> {
  if (typeof data !== "object" || data === null) return {};
  return Object.fromEntries(
    Object.entries(data).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
}

export async function request<T>(path: string, options: Options = {}): Promise<T> {
  const { method = "GET", body, locale, timeout = defaultTimeout } = options;
  const headers: Record<string, string> = {};
  const form = body instanceof FormData;
  if (body !== undefined && !form) headers["Content-Type"] = "application/json";
  if (locale) headers["Accept-Language"] = locale;

  const response = await fetch(path, {
    method,
    headers,
    body: body === undefined ? undefined : form ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  }).catch(() => null);
  if (!response) throw new RequestError(0);

  const envelope = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!response.ok || !envelope?.success) {
    throw new RequestError(response.status, readFields(envelope?.data), envelope?.message);
  }
  return envelope.data;
}

export function statusOf(error: unknown): number {
  return error instanceof RequestError ? error.status : 0;
}
