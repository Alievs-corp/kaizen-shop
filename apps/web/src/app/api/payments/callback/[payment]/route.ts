import { NextResponse } from "next/server";
import { z } from "zod";

import { apiRequest } from "@/lib/api/client";
import { siteUrl } from "@/lib/env";
import { fail, failFrom, ok } from "@/lib/http";

type Context = { params: Promise<{ payment: string }> };

const paymentId = z.uuid();

function confirm(payment: string) {
  return apiRequest<{ orderId: string | null; certificateId: string | null }>(`/payments/${payment}/callback`, { method: "POST" });
}

export async function POST(_request: Request, context: Context) {
  const payment = paymentId.safeParse((await context.params).payment);
  if (!payment.success) return fail(404, "Not found");
  try {
    await confirm(payment.data);
    return ok(null);
  } catch (error) {
    return failFrom(error);
  }
}

export async function GET(_request: Request, context: Context) {
  const result = new URL("/checkout/result", siteUrl);
  const payment = paymentId.safeParse((await context.params).payment);
  if (payment.success) {
    const confirmed = await confirm(payment.data).catch(() => null);
    if (confirmed?.orderId) result.searchParams.set("order", confirmed.orderId);
    else if (confirmed?.certificateId) result.searchParams.set("certificate", confirmed.certificateId);
  }
  return NextResponse.redirect(result, 303);
}
