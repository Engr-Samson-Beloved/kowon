import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { storefrontHandleFromHost } from "./lib/storefront-domain";

// Routes that require authentication
const PROTECTED_ROUTES = [
  "/dashboard",
  "/profile/edit",
  "/admin",
];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const requestHost = (request.headers.get("x-forwarded-host") || request.headers.get("host") || "")
    .split(",")[0]
    .trim()
    .toLowerCase();
  const hostname = requestHost.split(":")[0];

  if (hostname === "app.kowon.ng" && pathname === "/") {
    const target = request.nextUrl.clone();
    target.pathname = "/discover";
    return NextResponse.redirect(target);
  }

  const handle = storefrontHandleFromHost(requestHost);
  if (handle) {
    if (pathname === "/") {
      const target = request.nextUrl.clone();
      target.pathname = `/s/${handle}`;
      return NextResponse.rewrite(target);
    }
  }

  // Check if route needs protection
  const isProtected = PROTECTED_ROUTES.some((route) => pathname.startsWith(route));

  if (!isProtected) {
    return NextResponse.next();
  }

  // Look for either Supabase SSR cookies or our client-synced session marker cookie
  const hasAuthCookie = request.cookies.getAll().some(
    (cookie) =>
      (cookie.name.includes("sb-") && cookie.name.includes("auth-token")) ||
      (cookie.name === "kowon-auth" && cookie.value === "1")
  );

  if (!hasAuthCookie) {
    const loginUrl = new URL("/auth/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/dashboard/:path*",
    "/profile/edit",
    "/admin/:path*",
  ],
};
