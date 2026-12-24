import type { ApiEnvelope } from "@/lib/api/types";

export type SessionResult<Data> = { ok: boolean; status: number; data: Data | null };

export async function callSession<Data>(
  path: string,
  method: "POST" | "DELETE",
  body?: unknown,
): Promise<SessionResult<Data>> {
  const response = await fetch(path, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => null);
  if (!response) return { ok: false, status: 0, data: null };
  const envelope = (await response.json().catch(() => null)) as ApiEnvelope<Data> | null;
  return {
    ok: response.ok && envelope?.success === true,
    status: response.status,
    data: envelope?.data ?? null,
  };
}
