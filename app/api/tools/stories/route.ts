import type { NextRequest } from "next/server";
import { systemBlocks } from "@/lib/ai/context";
import { runAi } from "@/lib/ai/route";
import {
  STORIES_PASTE_FORMAT,
  STORIES_SCHEMA,
  STORIES_TASK,
  parseStoriesInput,
  storiesFixture,
  storiesUser,
  validateStories,
} from "@/lib/ai/tools";
import { memberInput } from "@/lib/llm";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  return runAi(req, parseStoriesInput, async (input) => ({
    system: await systemBlocks(STORIES_TASK, { selling: true, member: { kpis: false } }),
    user: storiesUser(input, memberInput),
    answerFormat: STORIES_PASTE_FORMAT,
    schema: STORIES_SCHEMA,
    validate: validateStories,
    mock: storiesFixture,
  }));
}
