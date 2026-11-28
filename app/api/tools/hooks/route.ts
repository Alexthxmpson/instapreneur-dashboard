import type { NextRequest } from "next/server";
import { systemBlocks } from "@/lib/ai/context";
import { runAi } from "@/lib/ai/route";
import { HOOKS_PASTE_FORMAT, HOOKS_SCHEMA, HOOKS_TASK, hooksFixture, hooksUser, parseHooksInput, validateHooks } from "@/lib/ai/tools";
import { memberInput } from "@/lib/llm";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  return runAi(req, parseHooksInput, async (input) => ({
    system: await systemBlocks(HOOKS_TASK, { selling: true, member: { kpis: false } }),
    user: hooksUser(input, memberInput),
    answerFormat: HOOKS_PASTE_FORMAT,
    schema: HOOKS_SCHEMA,
    validate: validateHooks,
    mock: hooksFixture,
  }));
}
