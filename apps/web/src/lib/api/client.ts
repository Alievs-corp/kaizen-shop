import "server-only";

import { apiUrl } from "@/lib/env";

import type { ApiEnvelope } from "./types";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly data: unknown,
  ) {
    super(message);
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  locale?: string;
  token?: string;
  revalidate?: number;
  visitor?: Record<string, string>;
};

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, locale, token, revalidate, visitor } = options;
  const headers: Record<string, string> = { ...visitor, Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (locale) headers["Accept-Language"] = locale;
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${apiUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    ...(revalidate === undefined ? { cache: "no-store" as const } : { next: { revalidate } }),
  });

  const envelope = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!response.ok || !envelope?.success) {
    throw new ApiError(response.status, envelope?.message ?? response.statusText, envelope?.data ?? null);
  }
  return envelope.data;
}
