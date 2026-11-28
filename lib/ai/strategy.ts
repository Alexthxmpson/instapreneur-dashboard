// strategy.md, voice.md and dos-and-donts.md: the same three files the
// instagram-audit skill writes in its Step 6, so the member's Claude and the
// dashboard share them.
import { obj, str } from "../validate";
import type { StrategyFile } from "./member";

export const VOICE_FORMAT = `voice.md (only from what they pasted or said; if there is nothing to go on, write "Not enough yet. Paste 2 or 3 things you wrote or said, then run this again.")
- "How you sound": five lines: energy, sentence length, how they open, how they explain, how they sign off.
- "Words you really use": words and phrases quoted from their samples.
- "Do": five rules, each with one example in their own words.
- "Don't": five things that would not sound like them (for example corporate words, hype, emoji walls, if their samples have none).
- "Examples": three hooks and one caption written in this voice.`;

export const STRATEGY_FORMAT = `strategy.md
- Goal for the next 90 days, the route (personal brand, faceless page with their own content, or business account), and what they sell or plan to sell.
- Who it is for: the one person they described, in two lines.
- Their angle: what they love, what people come to them for, what they have lived through, what they believe that others get wrong. One paragraph on why people would follow them and not someone else.
- Three pillars, each with one line on why it serves the follower and 10 post ideas taken from their own life, answers and best posts.
- The profile plan: three bios to pick from (three lines each), the name field, the one link or keyword, 3 to 5 highlights in order with names, and what to pin.
- The next step for followers: one path from post to keyword or link, and a reply starter for people who message first.
- A 30-day posting plan that fits their hours per week and how they show up on camera. Under 3 hours a week: plan 2 posts a week. Never plan more than they can keep up.
- The first three tests, one at a time.
- If they were not sure about the route: the recommendation and why. An offer, a story or expertise points to a personal brand. No camera, little time and pure interest in a topic point to a faceless page with their own content.

${VOICE_FORMAT}

dos-and-donts.md: their personal rules on one page.
- Do: the habits from the principles that matter most for their goal and route, eight at most, each with the principle id in backticks.
- Don't: the account and reach risks that apply to them, with the reason. Anything risky they said they tried (for example follow-for-follow, engagement groups, reposting, bought followers) or any block or warning goes here by name, for example "You did follow-for-follow in 2024: stop, and don't mass unfollow."
- Boundaries: what they said they don't want to talk about or be known for.`;

export const STRATEGY_TASK = `Task: write or update the member's three strategy files from their onboarding answers, their latest numbers and the principles.

Write each file in Markdown, in plain words, addressed to the member as "you". Use their own words and examples wherever you can. If a file already exists, keep what still fits and update it; do not start over. Where an answer is missing, write a short honest placeholder like "Not decided yet: answer the audience question in Start" instead of inventing facts. Compare numbers only with their own normal. Never use the word "guarantee".

The files and their sections:

${STRATEGY_FORMAT}`;

export const STRATEGY_PASTE_FORMAT = `Answer with the three files, nothing else. Start each file with its marker line exactly as shown, then the Markdown:
=== strategy.md ===
=== voice.md ===
=== dos-and-donts.md ===`;

export const STRATEGY_USER = "Write the three files now.";

export type StrategyResult = { strategy: string; voice: string; dosAndDonts: string };

export const STRATEGY_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["strategy", "voice", "dosAndDonts"],
  properties: {
    strategy: { type: "string", description: "strategy.md, Markdown" },
    voice: { type: "string", description: "voice.md, Markdown" },
    dosAndDonts: { type: "string", description: "dos-and-donts.md, Markdown" },
  },
};

export function validateStrategy(raw: unknown): StrategyResult {
  const r = obj(raw, "result");
  return { strategy: str(r.strategy, "strategy"), voice: str(r.voice, "voice"), dosAndDonts: str(r.dosAndDonts, "dosAndDonts") };
}

export function toFiles(r: StrategyResult): Record<StrategyFile, string> {
  return { "strategy.md": r.strategy, "voice.md": r.voice, "dos-and-donts.md": r.dosAndDonts };
}

/** Splits a pasted chat answer on the "=== name ===" markers. Unmarked text all goes to strategy.md. */
export function splitPasted(text: string): Partial<Record<StrategyFile, string>> {
  const re = /^\s*={2,}\s*(strategy\.md|voice\.md|dos-and-donts\.md)\s*={2,}\s*$/gim;
  const marks = [...text.matchAll(re)];
  if (!marks.length) return text.trim() ? { "strategy.md": text.trim() } : {};
  const out: Partial<Record<StrategyFile, string>> = {};
  marks.forEach((m, i) => {
    const start = (m.index ?? 0) + m[0].length;
    const end = i + 1 < marks.length ? marks[i + 1].index : text.length;
    const body = text
      .slice(start, end)
      .trim()
      .replace(/^```(?:markdown|md)?\n([\s\S]*?)\n```$/, "$1");
    if (body) out[m[1].toLowerCase() as StrategyFile] = body;
  });
  return out;
}

export function strategyFixture(): StrategyResult {
  return {
    strategy: `# Your strategy

## Goal for the next 90 days
A proper start: post twice a week without breaks, and get the first conversations with people who want quick dinners.
Route: personal brand, voice and hands on camera. You plan to offer a simple weekly meal plan later.

## Who it is for
Parents in their 30s with full-time jobs who get home tired at 18:00.
They want a real dinner in 20 minutes without a long shopping list.

## Your angle
You cook for four every weeknight after a full shift, so you live the problem your follower has. Friends ask you for your "Tuesday dinners". You believe a good dinner needs fewer ingredients, not more time. People follow you because you show the real version, on a real weeknight.

## Pillars
1. **20-minute dinners**: the main reason people follow.
   Ideas: one-pan pasta, sheet-pan chicken, fridge clear-out fried rice, and 7 more from your own week.
2. **Sunday prep**: saves your follower three weeknights.
3. **Kitchen shortcuts**: small wins people send to a friend.

## Profile plan
Bio option 1:
Quick dinners for working parents
20 minutes, one pan, real weeknights
Comment DINNER for this week's plan

## Next step for followers
Post, then comment DINNER, then you send the plan by hand and ask what they cook most.

## 30-day plan
Two posts a week: Tuesday reel, Saturday carousel. Stories on three days.

## First three tests
1. Open on the finished plate for two weeks.
2. Carousel with the steps as slides.
3. One post with a keyword in the caption.
`,
    voice: `# Your voice

## How you sound
- Calm energy, a little dry humour.
- Short sentences.
- You open with the problem.
- You explain by showing the steps.
- You sign off with "Enjoy it."

## Words you really use
"proper dinner", "zero energy", "honestly"

## Do
1. Start with the moment: "It's 18:10 and nobody has a plan."

## Don't
1. No hype words.

## Examples
Hooks: "Dinner in 20 minutes on a zero energy Tuesday"
`,
    dosAndDonts: `# Your do's and don'ts

## Do
- Show the point in the first 3 seconds (\`content-first-seconds-retention\`).
- Compare each post with your own normal (\`content-baseline-normal\`).

## Don't
- Never use engagement groups: Instagram reads them as fake activity.

## Boundaries
- Your kids' faces stay off the page.
`,
  };
}
