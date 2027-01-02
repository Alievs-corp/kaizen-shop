import "server-only";

import { z } from "zod";

import { apiRequest } from "@/lib/api/client";
import type { AuthResponse } from "@/lib/api/types";
import type { SignInMode } from "@/lib/credentials";
import { fail, failFrom, isSameOrigin, ok } from "@/lib/http";
import { saveSession } from "@/lib/session";
import { visitorHeaders } from "@/lib/visitor";

const schema = z.object({
  email: z.string().trim().min(3).max(254),
  password: z.string().min(1).max(200),
});

export function passwordSession(mode: SignInMode) {
  return async function POST(request: Request) {
    if (!isSameOrigin(request)) return fail(403, "Forbidden");
    const body = schema.safeParse(await request.json().catch(() => null));
    if (!body.success) return fail(400, "Invalid email or password");
    try {
      const auth = await apiRequest<AuthResponse>(`/auth/${mode}`, {
        method: "POST",
        body: body.data,
        visitor: visitorHeaders(request),
      });
      await saveSession(auth);
      return ok(auth.user);
    } catch (error) {
      return failFrom(error);
    }
  };
}
