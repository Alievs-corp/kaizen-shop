import { z } from "zod";

import { apiRequest } from "@/lib/api/client";
import type { CodeRequest } from "@/lib/api/types";
import { fail, failFrom, isSameOrigin, ok } from "@/lib/http";
import { visitorHeaders } from "@/lib/visitor";

const schema = z.object({ phone: z.string().trim().min(9).max(20) });

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail(403, "Forbidden");
  const body = schema.safeParse(await request.json().catch(() => null));
  if (!body.success) return fail(400, "Invalid phone number");
  try {
    const sent = await apiRequest<CodeRequest>("/auth/otp/request", {
      method: "POST",
      body: body.data,
      visitor: visitorHeaders(request),
    });
    return ok(sent);
  } catch (error) {
    return failFrom(error);
  }
}
