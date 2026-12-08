import { NextResponse } from "next/server";
import { SESSION_COOKIE, readToken } from "@/lib/session-token";

/** Guards the admin panel: anyone without a valid ADMIN/STAFF session is sent to /admin/login. */
export async function proxy(req) {
  const { pathname } = req.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();
  const session = await readToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (session && (session.role === "ADMIN" || session.role === "STAFF")) return NextResponse.next();
  const url = new URL("/admin/login", req.url);
  url.searchParams.set("next", pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
