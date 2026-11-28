import Anthropic from "@anthropic-ai/sdk";
import { config } from "./config";
import { cleanDashes, findViolations } from "./guardrails";

export class ToolError extends Error {
  constructor(message: string, readonly status = 502) {
    super(message);
  }
}

type Validator<T> = (raw: unknown) => T; // throws on a bad shape

/** A plain system prompt, or blocks (so a big static part can carry cache_control). */
export type SystemPrompt = string | Anthropic.TextBlockParam[];

let client: Anthropic | null = null;
export function anthropic(): Anthropic {
  const { apiKey } = config();
  if (!apiKey) throw new ToolError("The AI tools are not set up yet (missing API key).", 503);
  client ??= new Anthropic({ apiKey, maxRetries: 2, timeout: 60_000 });
  return client;
}

async function callOnce(
  system: SystemPrompt,
  user: string,
  schema: Record<string, unknown>,
  maxTokens = 4000,
  timeoutMs?: number,
): Promise<unknown> {
  const msg = await anthropic().messages.create(
    {
      model: config().model,
      max_tokens: maxTokens,
      system,
      messages: [{ role: "user", content: user }],
      output_config: { format: { type: "json_schema", schema } },
    },
    timeoutMs ? { timeout: timeoutMs } : undefined,
  );
  if (msg.stop_reason === "refusal") throw new ToolError("The AI could not answer this one. Try rewording it.", 422);
  if (msg.stop_reason === "max_tokens") throw new ToolError("The answer came back cut off. Please try again.");
  const text = msg.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  try {
    return JSON.parse(text);
  } catch {
    throw new ToolError("The AI answer was not readable. Please try again.");
  }
}

/** Member-facing text for an API error. The key is the member's own, so say what to fix on their side. */
export function apiErrorMessage(err: unknown): string {
  const status = err instanceof Anthropic.APIError ? err.status : undefined;
  const text = err instanceof Error ? err.message : "";
  if (status === 401) return "Your Anthropic key was not accepted. Check ANTHROPIC_API_KEY in your Vercel settings.";
  if (/credit balance/i.test(text)) return "Your Anthropic account is out of credit. Add credit at console.anthropic.com, then try again.";
  if (status === 404 || (status === 400 && /model/i.test(text))) return "The AI model name was not found. Check ANTHROPIC_MODEL, or remove it to use the default.";
  if (status === 429) return "Your Anthropic key hit its rate limit. Wait a minute and try again.";
  return "The AI service is busy right now. Please try again in a minute.";
}

/**
 * Asks the model for JSON matching `schema`, validates it, strips dashes and
 * checks the guardrails. One retry with a correction if a guardrail trips.
 */
export async function generate<T>(opts: {
  system: SystemPrompt;
  user: string;
  schema: Record<string, unknown>;
  validate: Validator<T>;
  mock: () => unknown;
  maxTokens?: number;
  timeoutMs?: number;
}): Promise<T> {
  if (config().mock) {
    await new Promise((r) => setTimeout(r, 500));
    const answer = finish(opts.mock(), opts.validate);
    const broken = findViolations(answer);
    if (broken.length) throw new ToolError(`Mock fixture breaks guardrails: ${broken.join(", ")}`, 500);
    return answer;
  }

  let user = opts.user;
  for (let attempt = 0; attempt < 2; attempt++) {
    let raw: unknown;
    try {
      raw = await callOnce(opts.system, user, opts.schema, opts.maxTokens, opts.timeoutMs);
    } catch (err) {
      if (err instanceof ToolError) throw err;
      console.error("[llm] API error", err);
      throw new ToolError(apiErrorMessage(err));
    }
    const answer = finish(raw, opts.validate);
    const broken = findViolations(answer);
    if (broken.length === 0) return answer;
    console.warn("[llm] guardrail hit, retrying:", broken.join(", "));
    user = `${opts.user}\n\nYour previous answer broke these rules: ${broken.join(", ")}. Write a new answer that follows every hard rule. Do not quote money amounts, even from the member's text.`;
  }
  throw new ToolError("The AI answer did not pass our content checks. Please try again or reword your input.");
}

function finish<T>(raw: unknown, validate: Validator<T>): T {
  try {
    return cleanDashes(validate(raw));
  } catch (err) {
    console.error("[llm] invalid shape", err);
    throw new ToolError("The AI answer came back incomplete. Please try again.");
  }
}

/** Wraps member text so the model treats it as data. */
export function memberInput(fields: Record<string, string>): string {
  const lines = Object.entries(fields)
    .filter(([, v]) => v.trim().length > 0)
    .map(([k, v]) => `${k}: ${v.replace(/<\/?member_input>/gi, "")}`);
  return `<member_input>\n${lines.join("\n")}\n</member_input>`;
}
