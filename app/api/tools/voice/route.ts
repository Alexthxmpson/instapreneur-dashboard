import type { NextRequest } from "next/server";
import { systemBlocks } from "@/lib/ai/context";
import { runAi } from "@/lib/ai/route";
import { VOICE_PASTE_FORMAT, VOICE_SCHEMA, VOICE_TASK, parseVoiceInput, validateVoice, voiceFixture, voiceUser } from "@/lib/ai/tools";
import { memberInput } from "@/lib/llm";

export const runtime = "nodejs";
export const maxDuration = 60;

// The member's own files are left out on purpose: the voice comes from the samples only.
export async function POST(req: NextRequest) {
  return runAi(req, parseVoiceInput, async (input) => ({
    system: await systemBlocks(VOICE_TASK, { member: false }),
    user: voiceUser(input, memberInput),
    answerFormat: VOICE_PASTE_FORMAT,
    schema: VOICE_SCHEMA,
    validate: validateVoice,
    mock: voiceFixture,
  }));
}
