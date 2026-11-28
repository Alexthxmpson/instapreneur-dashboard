import type { NextRequest } from "next/server";
import { runAi } from "@/lib/ai/route";
import {
  SCORECARD_SCHEMA,
  SCORECARD_SYSTEM,
  parseScorecardInput,
  scorecardFixture,
  scorecardUserPrompt,
  validateScorecard,
} from "@/lib/scorecard";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  return runAi(req, parseScorecardInput, async (input) => ({
    system: SCORECARD_SYSTEM,
    user: scorecardUserPrompt(input),
    answerFormat:
      "Answer in plain text: Is it yours (yes or no and why), the five questions with points and a note each, the total out of 10, 3 fixes, and a stronger hook.",
    schema: SCORECARD_SCHEMA,
    validate: validateScorecard,
    mock: () => scorecardFixture(input),
  }));
}
