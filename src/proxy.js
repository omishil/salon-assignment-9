import { NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Optimistic auth check. It only verifies that a session cookie exists; the
 * server components and API routes still validate the session, role, and
 * banned status against the database.
 */
export function proxy(request) {
  if (getSessionCookie(request)) {
    return NextResponse.next();
  }

  const signInUrl = new URL("/signin", request.url);
  const { pathname, search } = request.nextUrl;
  signInUrl.searchParams.set("redirectTo", `${pathname}${search}`);

  return NextResponse.redirect(signInUrl);
}

export const config = {
  matcher: [
    "/dashboard",
    "/dashboard/:path*",
    "/services/:id",
    "/services/:id/book",
    "/success",
    "/cancel",
  ],
};
