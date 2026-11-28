// Token: test a pasted token, save it, or refresh the saved one. Read-only scopes only.
import type { NextRequest } from "next/server";
import { isDemo } from "@/lib/demo";
import { denied, fail, ok } from "@/lib/guard";
import { daysLeft, getToken, maskToken, refreshToken, saveToken, testToken } from "@/lib/instagram";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const no = denied(req);
  if (no) return no;
  const rec = await getToken();
  if (!rec) return ok({ token: null, demo: isDemo() });
  return ok({ token: { masked: maskToken(rec.token), kind: rec.token.startsWith("IG") ? "instagram" : "facebook", savedAt: rec.savedAt, refreshedAt: rec.refreshedAt ?? null, daysLeft: daysLeft(rec) }, demo: isDemo() });
}

export async function POST(req: NextRequest) {
  const no = denied(req);
  if (no) return no;
  const b = (await req.json().catch(() => ({}))) as { action?: string; token?: unknown; userId?: unknown };
  const token = typeof b.token === "string" ? b.token.trim() : "";
  const userId = typeof b.userId === "string" ? b.userId.trim() : undefined;
  try {
    if (b.action === "test" || b.action === "save") {
      if (!/^(IG|EA)[A-Za-z0-9_-]{20,}$/.test(token)) return fail(400, "That doesn't look like an Instagram token. It starts with IG (Instagram login) or EAA (Facebook login).");
      if (!token.startsWith("IG") && !userId) return fail(400, "A Facebook token (EAA...) also needs your Instagram user id.");
      const t = await testToken(token, userId);
      if (!t.ok) return fail(400, t.error);
      if (b.action === "save") await saveToken(token, userId);
      return ok({ username: t.username, followers: t.followers ?? null, saved: b.action === "save" });
    }
    if (b.action === "refresh") {
      const rec = await getToken();
      if (!rec) return fail(400, "No token saved yet.");
      const r = await refreshToken(rec);
      return r.refreshed ? ok({ note: r.note, daysLeft: daysLeft(r.rec) }) : fail(400, r.note);
    }
    return fail(400, "Unknown action.");
  } catch (err) {
    console.error("[token]", err);
    return fail(500, "Could not save the token. On Vercel, connect a Blob store first.");
  }
}
