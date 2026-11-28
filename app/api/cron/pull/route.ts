// Daily pull (vercel.json cron). Refreshes an Instagram Login token once it is 7 days old,
// then saves today's snapshot. Vercel sends "Authorization: Bearer $CRON_SECRET".
import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { InstagramError } from "@/lib/instagram";
import { pullAndSave } from "@/lib/snapshots";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorised(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return got.length === want.length && timingSafeEqual(got, want);
}

export async function GET(req: NextRequest) {
  if (!authorised(req)) return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  try {
    const r = await pullAndSave({ refreshAfterMs: 7 * 86_400_000 });
    return NextResponse.json({ ok: true, ...r });
  } catch (err) {
    const msg = err instanceof InstagramError ? err.message : "pull failed";
    console.error("[cron/pull]", err);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
