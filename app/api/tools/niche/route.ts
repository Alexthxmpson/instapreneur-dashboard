import type { NextRequest } from "next/server";
import { runAi } from "@/lib/ai/route";
import { NICHE_SCHEMA, NICHE_SYSTEM, nicheFixture, nicheUserPrompt, parseNicheInput, validateNiche } from "@/lib/niche";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  return runAi(req, parseNicheInput, async (input) => ({
    system: NICHE_SYSTEM,
    user: nicheUserPrompt(input),
    answerFormat:
      "Answer in plain text: the 3 niches, each with its page line, audience, the five scores and total, 5 post ideas and daily effort, then your pick and why.",
    schema: NICHE_SCHEMA,
    validate: validateNiche,
    mock: () => nicheFixture(input),
  }));
}
