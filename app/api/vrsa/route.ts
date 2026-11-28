import type { NextRequest } from "next/server";
import { denied, fail, ok } from "@/lib/guard";
import { addResearch, addResearchCsv, readResearch, removeResearch } from "@/lib/research";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const no = denied(req);
  if (no) return no;
  return ok({ research: await readResearch() });
}

export async function POST(req: NextRequest) {
  const no = denied(req);
  if (no) return no;
  const b = (await req.json().catch(() => ({}))) as { action?: string; post?: Record<string, unknown>; text?: unknown; id?: unknown };
  try {
    if (b.action === "add" && b.post && typeof b.post === "object") return ok({ post: await addResearch(b.post) });
    if (b.action === "csv" && typeof b.text === "string") {
      if (b.text.length > 500_000) return fail(400, "That file is too big. Keep it under 500 rows.");
      const added = await addResearchCsv(b.text);
      if (!added) return fail(400, "No rows found. Check the columns: url,account,account_followers,views,likes,posted,style_fit,e_type,topic,notes");
      return ok({ added });
    }
    if (b.action === "delete" && typeof b.id === "string") {
      await removeResearch(b.id);
      return ok();
    }
    return fail(400, "Unknown action.");
  } catch (err) {
    console.error("[vrsa]", err);
    return fail(500, "Could not save. On Vercel, connect a Blob store first (Settings).");
  }
}
