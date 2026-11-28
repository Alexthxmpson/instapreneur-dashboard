import type { NextRequest } from "next/server";
import { denied, fail, ok } from "@/lib/guard";
import { InstagramError } from "@/lib/instagram";
import { pullAndSave } from "@/lib/snapshots";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const no = denied(req);
  if (no) return no;
  try {
    return ok(await pullAndSave());
  } catch (err) {
    if (err instanceof InstagramError) return fail(400, err.message);
    console.error("[pull]", err);
    return fail(500, "The pull failed. Try again in a minute.");
  }
}
