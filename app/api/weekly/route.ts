import type { NextRequest } from "next/server";
import { denied, fail, ok } from "@/lib/guard";
import { addPulse } from "@/lib/pulse";

export const runtime = "nodejs";

const str = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: NextRequest) {
  const no = denied(req);
  if (no) return no;
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const change = str(b.change);
  const test = str(b.test);
  if (!change && !test) return fail(400, "Write the one change or the one test first.");
  try {
    await addPulse({
      date: new Date().toISOString().slice(0, 10),
      top: Array.isArray(b.top) ? b.top.map((t) => str(t, 200)).slice(0, 2) : [],
      change,
      test,
      note: str(b.note, 1000) || undefined,
      baseline: typeof b.baseline === "number" ? b.baseline : null,
      createdAt: new Date().toISOString(),
    });
    return ok();
  } catch (err) {
    console.error("[weekly]", err);
    return fail(500, "Could not save. On Vercel, connect a Blob store first (Settings).");
  }
}
