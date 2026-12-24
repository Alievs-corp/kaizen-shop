import "server-only";

import { cookies } from "next/headers";

import { apiRequest } from "@/lib/api/client";
import type { AuthResponse, User } from "@/lib/api/types";
import { createSingleFlight } from "@/lib/single-flight";

export const accessCookie = "kz_access";
export const refreshCookie = "kz_refresh";

const refreshLifetime = 60 * 60 * 24 * 30;

const rotate = createSingleFlight<AuthResponse>(10_000);

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export async function saveSession(auth: AuthResponse) {
  const store = await cookies();
  store.set(accessCookie, auth.accessToken, cookieOptions(auth.expiresIn));
  store.set(refreshCookie, auth.refreshToken, cookieOptions(refreshLifetime));
}

export async function clearSession() {
  const store = await cookies();
  store.delete(accessCookie);
  store.delete(refreshCookie);
}

export async function readTokens() {
  const store = await cookies();
  return {
    accessToken: store.get(accessCookie)?.value,
    refreshToken: store.get(refreshCookie)?.value,
  };
}

export async function refreshSession(refreshToken: string): Promise<AuthResponse> {
  const auth = await rotate(refreshToken, () =>
    apiRequest<AuthResponse>("/auth/refresh", { method: "POST", body: { refreshToken } }),
  );
  await saveSession(auth);
  return auth;
}

export async function getSessionUser(): Promise<User | null> {
  const { accessToken } = await readTokens();
  if (!accessToken) return null;
  try {
    return await apiRequest<User>("/me", { token: accessToken });
  } catch {
    return null;
  }
}
