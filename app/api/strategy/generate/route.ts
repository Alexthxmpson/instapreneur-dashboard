import type { NextRequest } from "next/server";
import { systemBlocks } from "@/lib/ai/context";
import { writeStrategy, STRATEGY_FILES } from "@/lib/ai/member";
import { runAi } from "@/lib/ai/route";
import {
  STRATEGY_PASTE_FORMAT,
  STRATEGY_SCHEMA,
  STRATEGY_TASK,
  STRATEGY_USER,
  strategyFixture,
  toFiles,
  validateStrategy,
} from "@/lib/ai/strategy";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  return runAi(
    req,
    () => null,
    async () => ({
      system: await systemBlocks(STRATEGY_TASK, { selling: true }),
      user: STRATEGY_USER,
      answerFormat: STRATEGY_PASTE_FORMAT,
      schema: STRATEGY_SCHEMA,
      validate: validateStrategy,
      mock: strategyFixture,
      maxTokens: 12000,
      timeoutMs: 280_000,
    }),
    async (result) => {
      const files = toFiles(result);
      for (const f of STRATEGY_FILES) await writeStrategy(f, files[f]);
    },
  );
}
