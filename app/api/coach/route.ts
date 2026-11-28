import type { NextRequest } from "next/server";
import { COACH_MOCK, coachSystem, parseMessages } from "@/lib/ai/coach";
import { aiReady, fail, gate } from "@/lib/ai/route";
import { config } from "@/lib/config";
import { cleanDashes, findViolations } from "@/lib/guardrails";
import { anthropic, apiErrorMessage } from "@/lib/llm";
import { clientIp, takeToken } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 120;

/** Sent at the end of a stream whose answer broke a guardrail; the page hides that answer. */
const GUARDRAIL_MARK = "\u0000GUARDRAIL";

export async function POST(req: NextRequest) {
  const blocked = gate(req);
  if (blocked) return blocked;
  if (!aiReady()) return fail(409, "No Anthropic key set. Use the Claude Project option below.", { noKey: true });

  const messages = parseMessages(await req.json().catch(() => null));
  if (!messages.length || messages[messages.length - 1].role !== "user") return fail(400, "Type a question first.");

  // The coach runs on the member's own key; the cap only guards against a runaway loop.
  const quota = takeToken(`coach:${clientIp(req.headers)}`, config().dailyCap * 10);
  if (!quota.ok) return fail(429, "That is a lot of questions for one day. The coach is back at midnight UTC.");

  const enc = new TextEncoder();
  const { mock, model } = config();
  const system = mock ? [] : await coachSystem();

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      let full = "";
      const send = (t: string) => {
        const clean = cleanDashes(t);
        full += clean;
        controller.enqueue(enc.encode(clean));
      };
      try {
        if (mock) {
          for (const word of COACH_MOCK.split(/(?<= )/)) {
            send(word);
            await new Promise((r) => setTimeout(r, 15));
          }
        } else {
          const stream = anthropic().messages.stream({ model, max_tokens: 1500, system, messages });
          req.signal.addEventListener("abort", () => stream.abort());
          for await (const ev of stream) {
            if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") send(ev.delta.text);
          }
        }
        if (findViolations(full).length) controller.enqueue(enc.encode(GUARDRAIL_MARK));
      } catch (err) {
        console.error("[coach] stream error", err);
        controller.enqueue(enc.encode(full ? "\n\n(The coach lost the connection. Please ask again.)" : `(${apiErrorMessage(err)})`));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}
