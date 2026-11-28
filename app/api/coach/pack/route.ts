import { NextResponse, type NextRequest } from "next/server";
import { projectPack } from "@/lib/ai/coach";
import { gate } from "@/lib/ai/route";

export const runtime = "nodejs";

/** Instructions and files for running the coach in a claude.ai Project, no key needed. */
export async function GET(req: NextRequest) {
  const blocked = gate(req);
  if (blocked) return blocked;
  return NextResponse.json(await projectPack(), { headers: { "Cache-Control": "no-store" } });
}
