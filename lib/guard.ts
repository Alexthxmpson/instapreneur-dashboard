// API helpers for the data routes. proxy.ts already gates every route; this is the second lock.
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_NAME, isAuthed } from "./auth";

export function denied(req: NextRequest): NextResponse | null {
  return isAuthed(req.cookies.get(COOKIE_NAME)?.value) ? null : NextResponse.json({ error: "Please log in to your dashboard first." }, { status: 401 });
}

export function fail(status: number, error: string): NextResponse {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

export function ok(body: Record<string, unknown> = {}): NextResponse {
  return NextResponse.json({ ok: true, ...body }, { headers: { "Cache-Control": "no-store" } });
}
