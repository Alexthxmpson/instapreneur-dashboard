// Prompts, schemas, validators and mock fixtures for the hooks, stories and
// voice tools. Safe to import from client components (no server code here).
import { field, InputError, list, obj, oneOf, str } from "../validate";
import { VOICE_FORMAT } from "./strategy";

// ---------- Hooks and captions ----------

export const CAPTION_TYPES = ["storytelling", "transformation", "direct", "informative"] as const;
export type CaptionType = (typeof CAPTION_TYPES)[number];

export const CAPTION_LABELS: Record<CaptionType, { title: string; line: string }> = {
  storytelling: { title: "Storytelling", line: "A short real moment from your life with a turn and a lesson." },
  transformation: { title: "Transformation", line: "Where you or someone started, what changed, where it is now." },
  direct: { title: "Direct", line: "Says plainly who it is for and the one next step, like a keyword." },
  informative: { title: "Informative", line: "Teaches one useful thing, in steps people save." },
};

export type HooksInput = { idea: string; format: string };
export type HooksResult = {
  hooks: { onScreen: string; spoken: string; why: string }[];
  captions: Record<CaptionType, string>;
};

export function parseHooksInput(body: unknown): HooksInput {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  return { idea: field(b.idea, "Your idea", 1200, true), format: field(b.format, "Format", 40) };
}

export const HOOKS_TASK = `Task: the member gives you one post idea. Write in their voice from voice.md (if voice.md is missing, write plainly and warmly).

1. Five hooks. Each has:
- onScreen: the first line on screen, max 10 words, topic plus result or tension (\`content-hook-structure\`).
- spoken: the first spoken line, max 20 words, that says or shows the point in the first 3 seconds (\`content-first-seconds-retention\`).
- why: one short line on why it could hold attention.
Make the five genuinely different: a number, a mistake, a before and after, a question, a strong opinion.

2. Four captions for the same idea, one of each type, each 60 to 160 words, in their voice:
- storytelling: a short real moment with a turn and a lesson.
- transformation: where they (or the situation) started, what changed, where it is now. No money, follower or result claims.
- direct: names who it is for and gives one next step (a keyword or the link in bio from their strategy, if there is one).
- informative: teaches one useful thing in clear steps people would save.
Use the caption definitions from the selling file if it is in your context. Never invent facts about the member: where a detail is needed, leave a short [placeholder] in square brackets. No hashtag walls, at most 3 hashtags.`;

export const HOOKS_PASTE_FORMAT =
  "Answer with two headings: 'Hooks' (5 numbered items, each with On screen, Spoken and Why) and 'Captions' (Storytelling, Transformation, Direct, Informative).";

export function hooksUser(input: HooksInput, wrap: (f: Record<string, string>) => string): string {
  return `Write hooks and captions for this idea.\n\n${wrap({ Idea: input.idea, Format: input.format || "Not given" })}`;
}

export const HOOKS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["hooks", "captions"],
  properties: {
    hooks: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["onScreen", "spoken", "why"],
        properties: { onScreen: { type: "string" }, spoken: { type: "string" }, why: { type: "string" } },
      },
    },
    captions: {
      type: "object",
      additionalProperties: false,
      required: [...CAPTION_TYPES],
      properties: Object.fromEntries(CAPTION_TYPES.map((t) => [t, { type: "string" }])),
    },
  },
};

export function validateHooks(raw: unknown): HooksResult {
  const r = obj(raw, "result");
  const c = obj(r.captions, "captions");
  return {
    hooks: list(r.hooks, 5, "hooks").map((h, i) => {
      const o = obj(h, `hooks[${i}]`);
      return { onScreen: str(o.onScreen, "onScreen"), spoken: str(o.spoken, "spoken"), why: str(o.why, "why") };
    }),
    captions: Object.fromEntries(CAPTION_TYPES.map((t) => [t, str(c[t], t)])) as Record<CaptionType, string>,
  };
}

export function hooksFixture(): HooksResult {
  return {
    hooks: [
      { onScreen: "Dinner in 20 minutes, one pan", spoken: "This is what I cook when I get home at six with zero energy.", why: "Clear result and a time frame." },
      { onScreen: "3 mistakes that make weeknight dinners slow", spoken: "If dinner takes you an hour, it is probably one of these three.", why: "A number and a problem they recognise." },
      { onScreen: "Tuesday at 18:10, nobody has a plan", spoken: "It's ten past six, the kids are hungry, and I have one pan.", why: "Drops them straight into the moment." },
      { onScreen: "Why are your weeknight dinners so hard?", spoken: "Most weeknight dinners fail before you even start cooking.", why: "A question with tension." },
      { onScreen: "Stop planning seven dinners", spoken: "You don't need seven recipes, you need three you can do half asleep.", why: "A strong opinion people react to." },
    ],
    captions: {
      storytelling:
        "Last Tuesday I got home at ten past six. Nothing defrosted, two hungry kids, one tired parent. I opened the fridge, found half a pepper, rice from Sunday and four eggs. Fifteen minutes later we had fried rice, and nobody asked for takeaway. That night taught me something: a weeknight dinner doesn't need a plan for seven days, it needs a plan for the worst day. Save this for yours.",
      transformation:
        "A year ago dinner on a workday meant an hour in the kitchen and a pile of pans. Now it is twenty minutes and one pan. What changed was not more time. I cut every recipe down to five ingredients and prepped two things on Sunday. Here is the exact Sunday list I use: [your list].",
      direct:
        "This is for parents who work full time and get home with no plan. Every week I share three dinners that take twenty minutes and one pan. Comment DINNER and I'll send you this week's three.",
      informative:
        "How to make one-pan fried rice in 15 minutes: 1. Use cold rice from yesterday. 2. Heat the pan hot before anything goes in. 3. Eggs first, then out. 4. Veg, rice, soy, eggs back in. Save this for a night you have nothing planned.",
    },
  };
}

// ---------- Stories ----------

export type StoriesInput = { topic: string; nextStep: string };
export type StoriesResult = {
  sequence: { stage: "attention" | "value" | "relatable" | "next step"; frame: string; sticker: string }[];
  week: { day: string; type: string; idea: string }[];
};
const STAGES = ["attention", "value", "relatable", "next step"] as const;
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

export function parseStoriesInput(body: unknown): StoriesInput {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  return { topic: field(b.topic, "Topic", 600, true), nextStep: field(b.nextStep, "Next step", 200) };
}

export const STORIES_TASK = `Task: plan Instagram Stories for the member, in their voice from voice.md.

1. sequence: one AVR story sequence of 4 to 6 frames about the topic, in this order:
- attention: a frame that makes people stop and tap, best with a poll or question sticker or a strong photo of their own.
- value: one or two frames that teach, help or entertain.
- relatable: a frame where they share a similar problem they had and how they handled it.
- next step: only if they gave one or their strategy has one (a keyword, a link): one soft frame with that next step. Otherwise end on a question sticker.
Each frame: stage, frame (what is on screen and what they say, max 40 words), sticker (poll, question, quiz, slider, link, keyword or none).

2. week: a 7-day story plan, Monday to Sunday, mixing everyday life, value, proof of progress and gentle invites (polls, a keyword) in a rhythm that suits their week. Proof means their own small wins and work, never income or follower numbers. Each day: day, type (life, value, proof, invite), idea in one line from their own life and pillars.

Keep it doable in a few minutes a day, filmed on a phone. Use the story method from the selling file if it is in your context.`;

export const STORIES_PASTE_FORMAT =
  "Answer with two headings: 'Story sequence' (numbered frames with stage, frame and sticker) and 'This week' (Monday to Sunday, one line each with the type).";

export function storiesUser(input: StoriesInput, wrap: (f: Record<string, string>) => string): string {
  return `Plan stories for this topic.\n\n${wrap({ Topic: input.topic, "Next step for viewers": input.nextStep || "Not given" })}`;
}

export const STORIES_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["sequence", "week"],
  properties: {
    sequence: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["stage", "frame", "sticker"],
        properties: { stage: { type: "string", enum: [...STAGES] }, frame: { type: "string" }, sticker: { type: "string" } },
      },
    },
    week: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["day", "type", "idea"],
        properties: { day: { type: "string", enum: [...DAYS] }, type: { type: "string" }, idea: { type: "string" } },
      },
    },
  },
};

export function validateStories(raw: unknown): StoriesResult {
  const r = obj(raw, "result");
  return {
    sequence: list(r.sequence, 3, "sequence")
      .concat(Array.isArray(r.sequence) ? r.sequence.slice(3, 6) : [])
      .map((f, i) => {
        const o = obj(f, `sequence[${i}]`);
        return { stage: oneOf(o.stage, STAGES, "stage"), frame: str(o.frame, "frame"), sticker: str(o.sticker, "sticker") };
      }),
    week: list(r.week, 7, "week").map((d, i) => {
      const o = obj(d, `week[${i}]`);
      return { day: str(o.day, "day"), type: str(o.type, "type"), idea: str(o.idea, "idea") };
    }),
  };
}

export function storiesFixture(): StoriesResult {
  return {
    sequence: [
      { stage: "attention", frame: "Photo of an empty fridge. Text: Be honest, what's for dinner tonight?", sticker: "poll: I have a plan / No idea" },
      { stage: "value", frame: "Three things I always keep in so dinner takes 15 minutes: rice, eggs, frozen veg.", sticker: "none" },
      { stage: "value", frame: "Quick clip: cold rice in a hot pan, eggs, veg, soy. Done.", sticker: "quiz: what goes in first?" },
      { stage: "relatable", frame: "I used to order takeaway three times a week because I had nothing planned. This fixed it.", sticker: "slider" },
      { stage: "next step", frame: "Want my three dinners for this week? Send me DINNER.", sticker: "keyword" },
    ],
    week: [
      { day: "Monday", type: "life", idea: "Your Monday after work, real kitchen, no tidy up." },
      { day: "Tuesday", type: "value", idea: "One shortcut from tonight's dinner." },
      { day: "Wednesday", type: "invite", idea: "Poll: what should I cook Thursday?" },
      { day: "Thursday", type: "proof", idea: "Cook the poll winner and show it." },
      { day: "Friday", type: "invite", idea: "Send DINNER for next week's three dinners." },
      { day: "Saturday", type: "life", idea: "Market or shopping run, what you pick and why." },
      { day: "Sunday", type: "proof", idea: "Sunday prep in 60 seconds, the boxes ready for the week." },
    ],
  };
}

// ---------- Voice ----------

export type VoiceInput = { samples: string[]; platform: string; words: string };
export type VoiceResult = { voiceMd: string; summary: string };

export function parseVoiceInput(body: unknown): VoiceInput {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const raw = Array.isArray(b.samples) ? b.samples : [];
  const samples = raw.map((s, i) => field(s, `Sample ${i + 1}`, 4000)).filter(Boolean).slice(0, 5);
  if (samples.length < 2) throw new InputError("Please paste at least 2 samples.");
  return { samples, platform: field(b.platform, "Platform", 60), words: field(b.words, "Three words", 200) };
}

export const VOICE_TASK = `Task: build the member's voice profile from the samples they pasted (captions, messages, transcripts, from any platform). Describe how they really write and talk, from the samples only. Quote their real words. Do not make them sound more polished than they are.

Write voice.md in Markdown with these sections:
${VOICE_FORMAT}

Also give summary: one sentence describing their voice, for the member to read first.`;

export const VOICE_PASTE_FORMAT = "Answer with voice.md as Markdown, then one line starting 'Summary:'.";

export function voiceUser(input: VoiceInput, wrap: (f: Record<string, string>) => string): string {
  const fields: Record<string, string> = {};
  input.samples.forEach((s, i) => (fields[`Sample ${i + 1}`] = s));
  if (input.platform) fields["Where these are from"] = input.platform;
  if (input.words) fields["Three words a friend would use for how they talk"] = input.words;
  return `Build the voice profile from these samples.\n\n${wrap(fields)}`;
}

export const VOICE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["voiceMd", "summary"],
  properties: { voiceMd: { type: "string" }, summary: { type: "string" } },
};

export function validateVoice(raw: unknown): VoiceResult {
  const r = obj(raw, "result");
  return { voiceMd: str(r.voiceMd, "voiceMd"), summary: str(r.summary, "summary") };
}

export function voiceFixture(): VoiceResult {
  return {
    summary: "Calm and practical, short sentences, a little dry humour, always starts with the real moment.",
    voiceMd: `# Your voice

## How you sound
- Energy: calm, a little dry humour.
- Sentences: short, often under ten words.
- Opening: you start with the moment ("It's six, nothing defrosted.").
- Explaining: you show the steps in order.
- Sign off: "Enjoy it." or a question back.

## Words you really use
"honestly", "proper dinner", "zero energy", "that's it"

## Do
1. Start in the moment: "It's six and nobody has a plan."
2. Keep steps numbered: "1. Cold rice. 2. Hot pan."
3. Admit the mess: "Not pretty, but it's dinner."
4. Ask one question at the end: "What's your zero energy dinner?"
5. Use "honestly" when you give your opinion.

## Don't
1. No corporate words like "optimise" or "solution".
2. No hype or exclamation marks in a row.
3. No emoji walls.
4. No long intros before the point.
5. No pretending it is always calm at home.

## Examples
Hooks:
- "Dinner in 20 minutes on a zero energy Tuesday"
- "Honestly, you need three recipes, not seven"
- "It's six and nothing is defrosted"

Caption:
It's six and nothing is defrosted. Honestly, this is most Tuesdays. Cold rice, two eggs, frozen peas, one hot pan. Fifteen minutes. That's it. What's your zero energy dinner?
`,
  };
}
