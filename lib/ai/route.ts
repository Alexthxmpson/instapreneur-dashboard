// Shared flow for every AI route: gate, input check, then either the model call
// (member's own key, or MOCK_LLM fixtures) or, without a key, the full prompt so
// the member can paste it into their own Claude.
import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_NAME, gateConfigured, isAuthed } from "../auth";
import { config } from "../config";
import { generate, type SystemPrompt, ToolError } from "../llm";
import { clientIp, refundToken, takeToken } from "../ratelimit";
import { InputError } from "../validate";

export function fail(status: number, error: string, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ error, ...extra }, { status, headers: { "Cache-Control": "no-store" } });
}

/** Null when the visitor may use the API, otherwise the error response. */
export function gate(req: NextRequest): NextResponse | null {
  if (!gateConfigured()) return fail(503, "The dashboard is not set up yet (no DASHBOARD_PASSWORD).");
  if (!isAuthed(req.cookies.get(COOKIE_NAME)?.value)) return fail(401, "Please log in first.");
  return null;
}

/** True when AI calls can run here: a key, or mock mode. */
export function aiReady(): boolean {
  const { apiKey, mock } = config();
  return Boolean(apiKey) || mock;
}

export function systemText(system: SystemPrompt): string {
  return typeof system === "string" ? system : system.map((b) => b.text).join("\n\n");
}

/** One paste-able prompt: instructions, then the task, then how to answer in a chat. */
export function pastePrompt(system: SystemPrompt, user: string, answerFormat: string): string {
  return `${systemText(system)}\n\n---\n\n${user}\n\n${answerFormat}`.trim();
}

export type AiJob<O> = {
  system: SystemPrompt;
  user: string;
  /** How to lay out the answer when pasted into a chat (no JSON schema there). */
  answerFormat: string;
  schema: Record<string, unknown>;
  validate: (raw: unknown) => O;
  mock: () => unknown;
  maxTokens?: number;
  timeoutMs?: number;
};

export type AiResponse<O> = { result: O; remaining: number } | { prompt: string };

export async function runAi<I, O>(
  req: NextRequest,
  parse: (body: unknown) => I,
  job: (input: I) => Promise<AiJob<O>>,
  after?: (result: O, input: I) => Promise<void>,
): Promise<NextResponse> {
  const blocked = gate(req);
  if (blocked) return blocked;

  let input: I;
  try {
    input = parse(await req.json().catch(() => ({})));
  } catch (err) {
    return fail(400, err instanceof InputError ? err.message : "Could not read the form. Please try again.");
  }

  const j = await job(input);
  if (!aiReady()) {
    return NextResponse.json({ prompt: pastePrompt(j.system, j.user, j.answerFormat) } satisfies AiResponse<O>, {
      headers: { "Cache-Control": "no-store" },
    });
  }

  const key = `ip:${clientIp(req.headers)}`;
  const { dailyCap } = config();
  const quota = takeToken(key, dailyCap);
  if (!quota.ok) return fail(429, `You have used all ${dailyCap} AI runs for today. They reset at midnight UTC.`);

  try {
    const result = await generate({
      system: j.system,
      user: j.user,
      schema: j.schema,
      validate: j.validate,
      mock: j.mock,
      maxTokens: j.maxTokens,
      timeoutMs: j.timeoutMs,
    });
    if (after) await after(result, input);
    return NextResponse.json({ result, remaining: quota.remaining } satisfies AiResponse<O>, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    refundToken(key);
    if (err instanceof ToolError) return fail(err.status, err.message);
    console.error("[ai] unexpected", err);
    return fail(500, "Something went wrong. Please try again.");
  }
}

/** A cached block for a big static context (principles, curriculum). */
export function cached(text: string): { type: "text"; text: string; cache_control: { type: "ephemeral" } } {
  return { type: "text", text, cache_control: { type: "ephemeral" } };
}
