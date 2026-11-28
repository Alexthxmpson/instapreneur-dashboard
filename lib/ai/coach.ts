// "Ask Alex": the coach chat. Teaching files and the member's own files go in
// cached system blocks; the conversation itself lives in the browser.
import "server-only";
import { SHARED_RULES } from "../guardrails";
import { curriculum, principles, selling } from "./content";
import { PERSONA, systemBlocks } from "./context";
import { kpiSummary, onboardingForPrompt, readStrategy } from "./member";

export const COACH_TASK = `You are "Ask Alex", the member's Instagram coach. Answer like a good coach on a quick call: warm, direct and practical, from first principles.

How to answer:
- Lead with the answer, then the why in one or two lines, then one concrete next step they can do today on their phone.
- Use their strategy files, onboarding answers and latest numbers. Refer to their own posts and their own normal when you talk about numbers, never to other creators' numbers.
- If a lesson in the curriculum covers the question, point them to it by title.
- If you would need a number you cannot see, say so and tell them where to find it in the dashboard.
- Keep answers short: usually under 180 words. Use a short list only when there are steps.
- If they ask for something against the rules (automation, buying followers, reposting other people's videos, income promises), say no kindly in one line and give the original-content way instead.
- You are not a lawyer, doctor or financial adviser. For those questions, say so and suggest they ask one.`;

export type ChatMessage = { role: "user" | "assistant"; content: string };

export function parseMessages(body: unknown): ChatMessage[] {
  const raw = body && typeof body === "object" ? (body as { messages?: unknown }).messages : null;
  if (!Array.isArray(raw)) return [];
  const msgs = raw
    .filter(
      (m): m is ChatMessage =>
        !!m &&
        typeof m === "object" &&
        ((m as ChatMessage).role === "user" || (m as ChatMessage).role === "assistant") &&
        typeof (m as ChatMessage).content === "string" &&
        (m as ChatMessage).content.trim().length > 0,
    )
    .map((m) => ({ role: m.role, content: m.content.slice(0, 6000) }))
    .slice(-30);
  // The API wants the first message from the user.
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  return msgs;
}

export async function coachSystem() {
  return systemBlocks(COACH_TASK, { curriculum: true, selling: true });
}

export const COACH_MOCK =
  "Good question. Start with your own normal: your last 12 posts sit around the same views, so judge the next post against that, not against anyone else.\n\nThe why: a post that beats your normal tells you which topic or hook to repeat. That is the only comparison that means something for your account.\n\nToday: open Posts, find the one post above your normal, and write down its first line. Make your next post on the same topic with a new first line in your own words.";

/** Everything a member needs to run the coach in a claude.ai Project instead. */
export async function projectPack(): Promise<{ instructions: string; files: { name: string; content: string }[] }> {
  const instructions = `${PERSONA}\n\n${SHARED_RULES}\n\n${COACH_TASK}\n\nThe files in this Project are your context: principles.md (the rules), selling.md (stories and captions that sell), the curriculum lessons, and the member's own strategy.md, voice.md, dos-and-donts.md, onboarding-answers.md and latest-numbers.md. Read them before you answer.`;
  const files: { name: string; content: string }[] = [];
  const p = await principles();
  if (p) files.push({ name: "principles.md", content: p });
  const s = await selling();
  if (s) files.push({ name: "selling.md", content: s });
  for (const l of await curriculum()) files.push({ name: `${l.slug}.md`, content: `# ${l.title}\n\n${l.body}` });
  for (const [name, text] of Object.entries(await readStrategy())) if (text.trim()) files.push({ name, content: text });
  const answers = await onboardingForPrompt();
  if (answers) files.push({ name: "onboarding-answers.md", content: `# Onboarding answers\n\n${answers}` });
  const k = await kpiSummary();
  if (k) files.push({ name: "latest-numbers.md", content: `# Latest numbers\n\n${k}` });
  return { instructions, files };
}
