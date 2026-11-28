import { NextResponse, type NextRequest } from "next/server";
import { fail, gate } from "@/lib/ai/route";
import { isStrategyFile, readStrategy, writeStrategy } from "@/lib/ai/member";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const blocked = gate(req);
  if (blocked) return blocked;
  return NextResponse.json({ files: await readStrategy() }, { headers: { "Cache-Control": "no-store" } });
}

/** Saves one edited file: { file: "voice.md", text }. */
export async function PUT(req: NextRequest) {
  const blocked = gate(req);
  if (blocked) return blocked;
  const b = (await req.json().catch(() => null)) as { file?: unknown; text?: unknown } | null;
  if (!b || !isStrategyFile(b.file) || typeof b.text !== "string") return fail(400, "Could not read the file.");
  if (b.text.length > 100_000) return fail(400, "That file is too long.");
  await writeStrategy(b.file, b.text);
  return NextResponse.json({ ok: true, files: await readStrategy() });
}
