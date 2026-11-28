import { NextResponse, type NextRequest } from "next/server";
import { fail, gate } from "@/lib/ai/route";
import { readOnboarding } from "@/lib/ai/member";
import { writeJSON } from "@/lib/store";
import type { OnboardingAnswers } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const blocked = gate(req);
  if (blocked) return blocked;
  return NextResponse.json({ onboarding: await readOnboarding() }, { headers: { "Cache-Control": "no-store" } });
}

/** Saves the whole answer set. Called after every answer. */
export async function PUT(req: NextRequest) {
  const blocked = gate(req);
  if (blocked) return blocked;
  const b = (await req.json().catch(() => null)) as Partial<OnboardingAnswers> | null;
  if (!b || (b.mode !== "quick" && b.mode !== "deep") || !b.answers || typeof b.answers !== "object") {
    return fail(400, "Could not read your answers.");
  }
  const answers: OnboardingAnswers["answers"] = {};
  for (const [id, v] of Object.entries(b.answers).slice(0, 200)) {
    if (!/^[\w-]{1,64}$/.test(id)) continue;
    if (typeof v === "string") answers[id] = v.slice(0, 4000);
    else if (Array.isArray(v)) answers[id] = v.filter((x): x is string => typeof x === "string").slice(0, 30).map((x) => x.slice(0, 200));
  }
  const saved: OnboardingAnswers = { mode: b.mode, answers, updatedAt: new Date().toISOString() };
  await writeJSON("onboarding.json", saved);
  return NextResponse.json({ onboarding: saved });
}
