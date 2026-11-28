import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_NAME, gateConfigured, isAuthed } from "./auth";
import { config } from "./config";
import { ToolError } from "./llm";
import { clientIp, refundToken, takeToken } from "./ratelimit";
import { InputError } from "./validate";

function fail(status: number, error: string, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ error, ...extra }, { status });
}

/** Shared flow for both tool routes: gate, input check, daily cap, model call. */
export async function runTool<I, O>(
  req: NextRequest,
  parse: (body: unknown) => I,
  run: (input: I) => Promise<O>,
): Promise<NextResponse> {
  if (!gateConfigured()) return fail(503, "The tools are not set up yet (no member passcode).");
  if (!isAuthed(req.cookies.get(COOKIE_NAME)?.value)) return fail(401, "Please enter the member passcode first.");

  let input: I;
  try {
    input = parse(await req.json());
  } catch (err) {
    return fail(400, err instanceof InputError ? err.message : "Could not read the form. Please try again.");
  }

  const key = `ip:${clientIp(req.headers)}`;
  const { dailyCap } = config();
  const quota = takeToken(key, dailyCap);
  if (!quota.ok) {
    return fail(429, `You have used all ${dailyCap} tool runs for today. They reset at midnight UTC.`, { remaining: 0 });
  }

  try {
    const result = await run(input);
    return NextResponse.json({ result, remaining: quota.remaining }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    refundToken(key);
    if (err instanceof ToolError) return fail(err.status, err.message);
    console.error("[tool] unexpected", err);
    return fail(500, "Something went wrong. Please try again.");
  }
}
