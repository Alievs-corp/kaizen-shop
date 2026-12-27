import { ApiError } from "@/lib/api/client";
import { apiUrl } from "@/lib/env";
import { fail, isSameOrigin } from "@/lib/http";
import { clearSession, readTokens, refreshSession } from "@/lib/session";

type Context = { params: Promise<{ path: string[] }> };

async function forward(request: Request, path: string[], token: string | undefined, body: ArrayBuffer | null) {
  const headers = new Headers({ Accept: "application/json" });
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);
  const language = request.headers.get("accept-language");
  if (language) headers.set("Accept-Language", language);
  const idempotency = request.headers.get("idempotency-key");
  if (idempotency) headers.set("Idempotency-Key", idempotency);
  const visitor = request.headers.get("x-forwarded-for");
  if (visitor) headers.set("X-Forwarded-For", visitor);
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const search = new URL(request.url).search;
  const target = `${apiUrl}/${path.map(encodeURIComponent).join("/")}${search}`;
  return fetch(target, { method: request.method, headers, body, cache: "no-store" });
}

async function renew(refreshToken: string) {
  try {
    return (await refreshSession(refreshToken)).accessToken;
  } catch (error) {
    if (!(error instanceof ApiError && (error.status === 401 || error.status === 403))) return null;
    await clearSession();
    return undefined;
  }
}

async function handle(request: Request, context: Context) {
  if (!isSameOrigin(request)) return fail(403, "Forbidden");
  const { path } = await context.params;
  if (path[0] === "auth" || path.some((segment) => segment === "." || segment === "..")) {
    return fail(404, "Not found");
  }

  const body = request.method === "GET" || request.method === "HEAD" ? null : await request.arrayBuffer();
  const { accessToken, refreshToken } = await readTokens();

  let response = accessToken ? await forward(request, path, accessToken, body).catch(() => null) : undefined;
  if (response === undefined || (response?.status === 401 && refreshToken)) {
    const token = refreshToken ? await renew(refreshToken) : undefined;
    if (token === null) return fail(502, "Service unavailable");
    response = await forward(request, path, token, body).catch(() => null);
  }
  if (!response) return fail(502, "Service unavailable");

  const headers = new Headers();
  for (const name of ["content-type", "content-disposition"]) {
    const value = response.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(response.body, { status: response.status, headers });
}

export { handle as DELETE, handle as GET, handle as PATCH, handle as POST, handle as PUT };
