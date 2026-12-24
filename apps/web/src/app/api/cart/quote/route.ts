import { z } from "zod";

import { apiRequest } from "@/lib/api/client";
import type { CartQuote } from "@/lib/api/types";
import { fail, failFrom, isSameOrigin, ok } from "@/lib/http";

const schema = z.object({
  items: z.array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(99) })).max(50),
});

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail(403, "Forbidden");
  const body = schema.safeParse(await request.json().catch(() => null));
  if (!body.success) return fail(400, "Invalid cart");
  try {
    const locale = request.headers.get("accept-language") ?? undefined;
    return ok(await apiRequest<CartQuote>("/cart/quote", { method: "POST", body: body.data, locale }));
  } catch (error) {
    return failFrom(error);
  }
}
