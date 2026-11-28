// One gate for the whole app: every page and API needs the dashboard password cookie,
// except the login itself, the daily cron (which checks CRON_SECRET) and the Claude connector
// (/api/mcp, which checks its own key: a member's Claude has no dashboard cookie). /.well-known/ stays
// open so a Claude client looking for an OAuth server gets a plain 404 instead of the login page.
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_NAME, isAuthed } from "@/lib/auth";

const OPEN = ["/login", "/api/login", "/api/logout", "/api/cron/", "/api/mcp", "/.well-known/"];

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (OPEN.some((p) => pathname === p || (p.endsWith("/") && pathname.startsWith(p)))) return NextResponse.next();
  if (isAuthed(req.cookies.get(COOKIE_NAME)?.value)) return NextResponse.next();
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Please log in to your dashboard first." }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|svg|ico|webmanifest|txt)$).*)"],
};
