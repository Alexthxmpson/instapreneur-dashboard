import { NextResponse, type NextRequest } from "next/server";
import { fail, gate } from "@/lib/ai/route";
import { readStrategy, type StrategyFile, writeStrategy } from "@/lib/ai/member";
import { splitPasted } from "@/lib/ai/strategy";
import { cleanDashes } from "@/lib/guardrails";

export const runtime = "nodejs";

/** The answer pasted back from the member's own Claude, split on the file markers and saved. */
export async function POST(req: NextRequest) {
  const blocked = gate(req);
  if (blocked) return blocked;
  const b = (await req.json().catch(() => null)) as { text?: unknown } | null;
  if (!b || typeof b.text !== "string" || !b.text.trim()) return fail(400, "Paste the answer first.");
  if (b.text.length > 200_000) return fail(400, "That answer is too long.");
  const parts = splitPasted(b.text);
  const names = Object.keys(parts) as StrategyFile[];
  if (!names.length) return fail(400, "Nothing to save in that answer.");
  for (const name of names) await writeStrategy(name, cleanDashes(parts[name]!));
  return NextResponse.json({ saved: names, files: await readStrategy() });
}
