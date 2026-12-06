import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// First line of defence: no session cookie, no dashboard.
// Pages and API routes still verify the token itself (lib/auth.ts).
export function proxy(request: NextRequest) {
  const hasSession = Boolean(request.cookies.get("token")?.value);

  if (!hasSession) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
