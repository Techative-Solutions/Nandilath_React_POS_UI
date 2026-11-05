import { NextResponse, type NextRequest } from "next/server";
import { API_ROUTES } from "@/constants/api-routes";
import { APP_ROUTES } from "@/constants/app-routes";
import {
  isValidSession,
  SESSION_COOKIE_NAME,
} from "@/services/auth-session";

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isAuthEndpoint =
    pathname === API_ROUTES.auth.login || pathname === API_ROUTES.auth.logout;

  if (isAuthEndpoint) return NextResponse.next();

  const isAuthenticated = isValidSession(
    request.cookies.get(SESSION_COOKIE_NAME)?.value,
  );

  if (pathname === APP_ROUTES.login) {
    return isAuthenticated
      ? NextResponse.redirect(new URL(APP_ROUTES.dashboard, request.url))
      : NextResponse.next();
  }

  if (!isAuthenticated) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Authentication is required." }, { status: 401 });
    }
    return NextResponse.redirect(new URL(APP_ROUTES.login, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)",
};
