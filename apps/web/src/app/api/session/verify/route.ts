import { z } from "zod";

import { apiRequest } from "@/lib/api/client";
import type { AuthResponse } from "@/lib/api/types";
import { fail, failFrom, isSameOrigin, ok } from "@/lib/http";
import { saveSession } from "@/lib/session";
import { visitorHeaders } from "@/lib/visitor";

const schema = z.object({
  phone: z.string().trim().min(9).max(20),
  code: z.string().regex(/^\d{4,8}$/),
});

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail(403, "Forbidden");
  const body = schema.safeParse(await request.json().catch(() => null));
  if (!body.success) return fail(400, "Invalid code");
  try {
    const auth = await apiRequest<AuthResponse>("/auth/otp/verify", {
      method: "POST",
      body: body.data,
      visitor: visitorHeaders(request),
    });
    await saveSession(auth);
    return ok(auth.user);
  } catch (error) {
    return failFrom(error);
  }
}
