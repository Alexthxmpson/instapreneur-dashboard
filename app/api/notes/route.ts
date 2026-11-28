import type { NextRequest } from "next/server";
import { denied, fail, ok } from "@/lib/guard";
import { saveNote } from "@/lib/snapshots";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const no = denied(req);
  if (no) return no;
  const b = (await req.json().catch(() => ({}))) as { id?: unknown; length_s?: unknown; pillar?: unknown; style_fit?: unknown };
  if (typeof b.id !== "string" || !/^[\w-]{1,64}$/.test(b.id)) return fail(400, "Unknown post.");
  try {
    await saveNote(b.id, {
      length_s: typeof b.length_s === "number" ? b.length_s : undefined,
      pillar: typeof b.pillar === "string" ? b.pillar : undefined,
      style_fit: typeof b.style_fit === "number" ? (b.style_fit as 1 | 2 | 3 | 4 | 5) : undefined,
    });
    return ok();
  } catch (err) {
    console.error("[notes]", err);
    return fail(500, "Could not save. On Vercel, connect a Blob store first (Settings).");
  }
}
