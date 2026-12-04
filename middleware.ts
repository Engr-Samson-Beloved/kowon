import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Routes that require authentication
const PROTECTED_ROUTES = [
  "/dashboard",
  "/profile/edit",
  "/admin",
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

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
    "/dashboard/:path*",
    "/profile/edit",
    "/admin/:path*",
  ],
};
