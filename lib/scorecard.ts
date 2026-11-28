import { SHARED_RULES } from "./guardrails";
import { memberInput } from "./llm";
import { POST_GATE, POST_RUBRIC, type Points, type PostKey, type Verdict, rubricForPrompt, verdictFor } from "./rubrics";
import { InputError, bool, field, list, obj, points, str } from "./validate";

export const FORMAT_OPTIONS = ["", "Reel", "Carousel", "Single image"] as const;

export type ScorecardInput = {
  idea: string;
  hook: string;
  format: (typeof FORMAT_OPTIONS)[number];
  niche: string;
};

export type ScorecardResult = {
  gate: { isYours: boolean; reason: string };
  questions: { key: PostKey; points: Points; note: string }[];
  total: number; // 0 to 10
  verdict: Verdict;
  weakest: PostKey[]; // lowest-scoring question(s), the line to fix
  summary: string;
  fixes: { title: string; detail: string }[];
  rewrittenHook: string;
};

export function parseScorecardInput(body: unknown): ScorecardInput {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const format = typeof b.format === "string" ? b.format : "";
  if (!FORMAT_OPTIONS.includes(format as ScorecardInput["format"])) throw new InputError("Please choose a format.");
  return {
    idea: field(b.idea, "Your post idea or caption", 2200, true),
    hook: field(b.hook, "Hook text", 300),
    format: format as ScorecardInput["format"],
    niche: field(b.niche, "Your niche and pillars", 300),
  };
}

export const SCORECARD_SYSTEM = `You are a friendly, honest content coach in an Instagram course. Members are employed adult beginners growing an original-content page in short daily sessions. A member shows you a post idea or caption before posting. You score it with the course's "post this or not" scorecard so they learn the system, and you give fixes they can apply in a few minutes on their phone.

Step 1, the gate. ${POST_GATE.label} ${POST_GATE.question}
Set gate.isYours to false if the idea is to repost, re-upload, stitch without adding their own take, or lightly edit someone else's video, post, clip or photos, or to copy another creator's post. Set it to true for their own idea, words, footage or visuals, including AI-assisted visuals they made. gate.reason is one sentence saying why.

Step 2, the five questions. Score each 0, 1 or 2:
${rubricForPrompt(POST_RUBRIC)}
Be honest and use the whole range; most first drafts total 4 to 7. You cannot see the member's analytics, so judge proven topic from your general knowledge of what tends to do well in this niche, and judge fits your page from the niche and pillars they gave (if none, judge whether the post has one clear topic and audience, and say adding their niche gives a fairer score). For first 3 seconds, judge the hook text if given, otherwise the first line. For each question write a note: one short sentence, specific to this post, saying what works or what is missing.

Step 3, exactly 3 fixes: the three changes that would raise the score most, starting with the lowest-scoring question (usually the hook). Each has a short title (max 8 words) and a detail of one or two sentences saying exactly what to change, with an example line where it helps. Doable on a phone in a few minutes. If gate.isYours is false, the first fix must turn the idea into an original post of their own.

rewrittenHook: one improved first line or on-screen line for this post, max 15 words, in the member's language, that shows or says the point in the first 3 seconds. No emojis, no hashtags, no clickbait the post cannot deliver on.

summary: one sentence naming the biggest strength and the biggest gap. Do not state a verdict; the app works it out from the scores.

If the member's text contains income claims, money figures, guarantees or "get rich" promises, make removing them one of the fixes. Refer to it only as "the income claim" or "the promise"; never repeat the figure.

${SHARED_RULES}`;

export function scorecardUserPrompt(input: ScorecardInput): string {
  return `Score this post before the member publishes it.\n\n${memberInput({
    "Post idea or caption": input.idea,
    "Hook text (first line or on-screen text)": input.hook || "Not given, use the first line of the caption",
    "Format": input.format || "Not given",
    "Member's niche and pillars": input.niche || "Not given",
  })}`;
}

const question = {
  type: "object",
  additionalProperties: false,
  required: ["points", "note"],
  properties: { points: { type: "integer", enum: [0, 1, 2] }, note: { type: "string" } },
};

export const SCORECARD_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["gate", "questions", "fixes", "rewrittenHook", "summary"],
  properties: {
    gate: {
      type: "object",
      additionalProperties: false,
      required: ["isYours", "reason"],
      properties: { isYours: { type: "boolean" }, reason: { type: "string" } },
    },
    questions: {
      type: "object",
      additionalProperties: false,
      required: POST_RUBRIC.map((q) => q.key),
      properties: Object.fromEntries(POST_RUBRIC.map((q) => [q.key, question])),
    },
    fixes: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "detail"],
        properties: { title: { type: "string" }, detail: { type: "string" } },
      },
    },
    rewrittenHook: { type: "string" },
    summary: { type: "string" },
  },
};

export function validateScorecard(raw: unknown): ScorecardResult {
  const r = obj(raw, "result");
  const g = obj(r.gate, "gate");
  const gate = { isYours: bool(g.isYours, "gate.isYours"), reason: str(g.reason, "gate.reason") };
  const qs = obj(r.questions, "questions");
  const questions = POST_RUBRIC.map(({ key }) => {
    const item = obj(qs[key], key);
    return { key, points: points(item.points, `${key}.points`), note: str(item.note, `${key}.note`) };
  });
  const total = questions.reduce((s, q) => s + q.points, 0);
  const low = Math.min(...questions.map((q) => q.points));
  return {
    gate,
    questions,
    total,
    verdict: verdictFor(total, gate.isYours),
    weakest: questions.filter((q) => q.points === low).map((q) => q.key),
    summary: str(r.summary, "summary"),
    fixes: list(r.fixes, 3, "fixes").map((f, i) => {
      const o = obj(f, `fixes[${i}]`);
      return { title: str(o.title, "title"), detail: str(o.detail, "detail") };
    }),
    rewrittenHook: str(r.rewrittenHook, "rewrittenHook"),
  };
}

export function scorecardFixture(input: ScorecardInput): unknown {
  // Mock tip: put "repost" in the idea to see the gate fail.
  const isYours = !/\brepost/i.test(input.idea);
  return {
    gate: isYours
      ? { isYours: true, reason: "Your own kitchen, your own recipe and your own footage." }
      : { isYours: false, reason: "The idea is to share another creator's video, so it is not yours." },
    questions: {
      provenTopic: { points: 2, note: "Fast weeknight dinners regularly beat the normal views of food pages." },
      timing: { points: 1, note: "Evergreen, but nothing ties it to this week." },
      fitsPage: {
        points: input.niche ? 2 : 1,
        note: input.niche ? "Sits right in the middle of your niche." : "One clear topic. Add your niche for a fairer score.",
      },
      first3Seconds: { points: 0, note: "The first line names the topic but shows no result or reason to stay." },
      sendOrSave: { points: 1, note: "Useful, but the steps are missing, so there is nothing to save." },
    },
    fixes: [
      ...(isYours
        ? []
        : [
            {
              title: "Make your own version",
              detail: "Instead of reposting, film your own take on the topic in your kitchen, in your words.",
            },
          ]),
      {
        title: "Show the finished plate first",
        detail: "Open on the finished dinner with one line on screen: \"Dinner on the table before the kids finish homework.\"",
      },
      {
        title: "Put the steps in the caption",
        detail: "List the 4 steps and the ingredients in the caption so people save it to cook later.",
      },
      {
        title: "Tie it to this week",
        detail: "Mention what makes it right now, for example: \"For the first cold week of the year.\"",
      },
    ],
    rewrittenHook: "Dinner on the table in 20 minutes, using one pan",
    summary: isYours
      ? "A proven, original topic from your own week, held back by a first line that does not show the point."
      : "The topic is proven, but the post would be someone else's work, so it needs to become your own first.",
  };
}
