import "server-only";

import { NextResponse } from "next/server";

import { ApiError } from "@/lib/api/client";

export function ok<T>(data: T, message = "OK") {
  return NextResponse.json({ success: true, message, data });
}

export function fail(status: number, message: string, data: unknown = null) {
  return NextResponse.json({ success: false, message, data }, { status });
}

export function failFrom(error: unknown) {
  if (error instanceof ApiError) return fail(error.status, error.message, error.data);
  return fail(502, "Service unavailable");
}

export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return request.method === "GET";
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  return new URL(origin).host === host;
}
