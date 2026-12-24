import { apiRequest } from "@/lib/api/client";
import { fail, isSameOrigin, ok } from "@/lib/http";
import { clearSession, getSessionUser, readTokens } from "@/lib/session";

export async function GET() {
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
