import { ApiError, apiRequest } from "@/lib/api/client";
import { fail, isSameOrigin, ok } from "@/lib/http";
import { clearSession, getSessionUser, readTokens, refreshSession } from "@/lib/session";

export async function GET() {
  const { accessToken, refreshToken } = await readTokens();
  if (!accessToken && refreshToken) {
    try {
      return ok((await refreshSession(refreshToken)).user);
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) await clearSession();
      return ok(null);
    }
  }
  return ok(await getSessionUser());
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return fail(403, "Forbidden");
  const { accessToken, refreshToken } = await readTokens();
  if (accessToken || refreshToken) {
    await apiRequest("/auth/logout", { method: "POST", token: accessToken, body: { refreshToken } }).catch(
      () => null,
    );
  }
  await clearSession();
  return ok(null);
}
