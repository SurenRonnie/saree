import { NextResponse } from "next/server";
import { SESSION_COOKIE, readToken } from "@/lib/session-token";

/**
 * 1. Admin subdomain (NEXT_PUBLIC_ADMIN_HOST, e.g. admin.varnamsaree.com): clean URLs such as
 *    /login or /products are served from /admin/login, /admin/products. "/" is the dashboard.
 * 2. On the storefront domain, /admin/* redirects to the admin subdomain.
 * 3. Every admin page needs an ADMIN/STAFF session, otherwise it goes to the login page.
 * Locally NEXT_PUBLIC_ADMIN_HOST is unset and the panel simply lives at /admin.
 */
const ADMIN_HOST = (process.env.NEXT_PUBLIC_ADMIN_HOST || "").toLowerCase();
const isAdminPath = (p) => /^\/admin(\/|$)/.test(p);
const PASS_THROUGH = /^\/(api|_next|uploads|\.well-known)(\/|$)/;
const HAS_EXTENSION = /\.[a-z0-9]{2,5}$/i;

const hostOf = (req) => (req.headers.get("x-forwarded-host") || req.headers.get("host") || "").split(":")[0].toLowerCase();
function originOf(req) {
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || req.nextUrl.host;
  const proto = req.headers.get("x-forwarded-proto") || req.nextUrl.protocol.replace(":", "");
  return `${proto}://${host}`;
}

export async function proxy(req) {
  const { pathname, search } = req.nextUrl;
  const onAdminHost = Boolean(ADMIN_HOST) && hostOf(req) === ADMIN_HOST;

  if (!onAdminHost) {
    if (!isAdminPath(pathname)) return NextResponse.next();
    // storefront domain → the panel lives on its own subdomain in production
    if (ADMIN_HOST) return NextResponse.redirect(`https://${ADMIN_HOST}${pathname.slice(6) || "/"}${search}`, 308);
    return guard(req, pathname, pathname, "/admin/login");
  }

  // admin subdomain: APIs, Next assets, uploads and public files pass straight through
  if (PASS_THROUGH.test(pathname) || HAS_EXTENSION.test(pathname)) return NextResponse.next();
  // the panel's own /admin/... links work as they are
  if (isAdminPath(pathname)) return guard(req, pathname, pathname, "/login");
  const target = `/admin${pathname === "/" ? "" : pathname}`;
  return guard(req, target, pathname, "/login");
}

/** target: the /admin/... route to render; shown: the path in the address bar; loginPath: where to sign in. */
async function guard(req, target, shown, loginPath) {
  const rewrite = () => (target === shown ? NextResponse.next() : NextResponse.rewrite(new URL(`${target}${req.nextUrl.search}`, req.url)));
  if (target === "/admin/login") return rewrite();
  const session = await readToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (session && (session.role === "ADMIN" || session.role === "STAFF")) return rewrite();
  const url = new URL(`${originOf(req)}${loginPath}`);
  url.searchParams.set("next", `${target}${req.nextUrl.search}`);
  return NextResponse.redirect(url);
}

export const config = {
  // everything except Next's static assets (the admin subdomain needs clean-URL rewrites)
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
