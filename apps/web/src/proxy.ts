import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";

import { routing } from "@/i18n/routing";

const storefront = createMiddleware(routing);

const publicAdminPaths = ["/admin/login"];

function guardAdmin(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const signedIn = request.cookies.has("kz_access") || request.cookies.has("kz_refresh");
  if (signedIn || publicAdminPaths.includes(pathname)) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = "/admin/login";
  url.search = pathname === "/admin" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return guardAdmin(request);
  return storefront(request);
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
