import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/authSession";

const ADMIN_PATHS = ["/admin"];
const ADMIN_LOGIN_PATH = "/admin/login";
const ACCOUNT_LOGIN_PATH = "/akun/masuk";
const ACCOUNT_REGISTER_PATH = "/akun/daftar";
const LEGACY_ADMIN_COOKIE = "klikkost_admin_session";

function isAdminPath(pathname: string) {
  return ADMIN_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

export async function middleware(request: NextRequest) {
  const { nextUrl, cookies } = request;
  const pathname = nextUrl.pathname;

  const isAdminRoute =
    isAdminPath(pathname) && pathname !== ADMIN_LOGIN_PATH;
  const isAccountRoute =
    pathname === "/akun" || pathname.startsWith("/akun/");
  const isPublicAccountRoute =
    pathname === ACCOUNT_LOGIN_PATH || pathname === ACCOUNT_REGISTER_PATH;
  const needsSessionCheck =
    isAdminRoute || (isAccountRoute && !isPublicAccountRoute);

  const isLegacyAdmin =
    !!process.env.ADMIN_SESSION_SECRET &&
    cookies.get(LEGACY_ADMIN_COOKIE)?.value === process.env.ADMIN_SESSION_SECRET;
  const sessionToken = cookies.get(SESSION_COOKIE_NAME)?.value;
  const session =
    needsSessionCheck && sessionToken
      ? await verifySessionToken(sessionToken)
      : null;

  if (isAdminRoute) {
    if (!isLegacyAdmin && session?.role !== "ADMIN") {
      const loginUrl = new URL(ADMIN_LOGIN_PATH, request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  if (
    isAccountRoute &&
    !isPublicAccountRoute &&
    !isLegacyAdmin &&
    !session
  ) {
    return NextResponse.redirect(new URL(ACCOUNT_LOGIN_PATH, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/akun", "/akun/:path*"],
};