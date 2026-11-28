import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_MAX_AGE, COOKIE_NAME, checkPasscode, cookieValue, gateConfigured } from "@/lib/auth";
import { config } from "@/lib/config";
import { clientIp, refundToken, takeToken } from "@/lib/ratelimit";

export const runtime = "nodejs";

const LOGIN_ATTEMPTS_PER_DAY = 20;

export async function POST(req: NextRequest) {
  if (!gateConfigured()) {
    return NextResponse.json({ error: "This dashboard has no password yet. Set DASHBOARD_PASSWORD in Vercel." }, { status: 503 });
  }
  // Mock mode without a passcode: the gate is open, nothing to check.
  if (!config().passcode) return NextResponse.json({ ok: true });

  const key = `login:${clientIp(req.headers)}`;
  if (!takeToken(key, LOGIN_ATTEMPTS_PER_DAY).ok) {
    return NextResponse.json({ error: "Too many tries today. Please try again tomorrow." }, { status: 429 });
  }

  const body = (await req.json().catch(() => ({}))) as { passcode?: unknown };
  const passcode = typeof body.passcode === "string" ? body.passcode : "";
  if (!checkPasscode(passcode)) {
    return NextResponse.json({ error: "That password is not right. It's the DASHBOARD_PASSWORD you set in Vercel." }, { status: 401 });
  }

  refundToken(key); // only wrong guesses count
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, cookieValue(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
  return res;
}
