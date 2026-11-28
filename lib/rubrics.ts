// The two scoring tables, word for word from the course lessons, so the tools
// and the classroom teach one system:
//   niche: course/module-1.md, lesson 1.2 "Pick your niche with a 10-point score"
//   post:  course/module-2.md, lesson 2.1 "Post this or not: the scorecard"
// Safe to import from client components (no server code here).

export type Points = 0 | 1 | 2;

export type RubricQuestion<K extends string> = {
  key: K;
  label: string;
  question: string;
  answers: [string, string, string]; // what 0, 1 and 2 points mean
};

export const NICHE_RUBRIC = [
  {
    key: "interest",
    label: "Interest",
    question: "Could I make 100 posts about this and still care?",
    answers: ["No", "Maybe", "Yes, easily"],
  },
  {
    key: "knowHow",
    label: "Know-how",
    question: "Do I know more than a beginner, or am I living it right now?",
    answers: ["No", "A bit", "Yes"],
  },
  {
    key: "demand",
    label: "Demand",
    question: "Can I find 10 or more active accounts in it with real comments?",
    answers: ["Under 3", "3 to 9", "10+"],
  },
  {
    key: "laterOffer",
    label: "Later offer",
    question: "Do people in this niche pay to solve problems (products, services, tools)?",
    answers: ["Not really", "Some", "Clearly"],
  },
  {
    key: "fitsLife",
    label: "Fits my life",
    question:
      "Can I make content from my phone with what's around me, and am I fine being publicly linked to it (employer, family)?",
    answers: ["No", "With effort", "Yes"],
  },
] as const satisfies readonly RubricQuestion<string>[];

export const POST_GATE = {
  label: "Is it yours?",
  question:
    "Your idea, your words, your footage or visuals (AI-assisted is fine). If it's someone else's video or post, the answer is no, whatever it scores.",
};

export const POST_RUBRIC = [
  {
    key: "provenTopic",
    label: "Proven topic",
    question: "Has this topic (not this exact post) done well for at least two accounts in your niche lately?",
    answers: ["No sign", "One", "Two or more, clearly above their normal"],
  },
  {
    key: "timing",
    label: "Timing",
    question: "Is it current, or evergreen and right for this week?",
    answers: ["Stale", "Neutral", "Timely or always relevant"],
  },
  {
    key: "fitsPage",
    label: "Fits your page",
    question: "Does it match one of your three pillars and the follower you described?",
    answers: ["No", "Loosely", "Exactly"],
  },
  {
    key: "first3Seconds",
    label: "First 3 seconds",
    question: "Can you show or say the point in the first 3 seconds (or slide 1)?",
    answers: ["No", "Sort of", "Yes, one clear line"],
  },
  {
    key: "sendOrSave",
    label: "Send or save",
    question: "Would your follower send it to a friend or save it for later?",
    answers: ["No", "Maybe", "Yes"],
  },
] as const satisfies readonly RubricQuestion<string>[];

export type NicheKey = (typeof NICHE_RUBRIC)[number]["key"];
export type PostKey = (typeof POST_RUBRIC)[number]["key"];

export type Verdict = "post" | "fix" | "park";

export const VERDICTS: Record<Verdict, { title: string; line: string }> = {
  post: { title: "Post it", line: "8 to 10: post it." },
  fix: { title: "Fix the weakest line", line: "5 to 7: fix the weakest line (usually the hook), then post." },
  park: {
    title: "Park it",
    line: "0 to 4: park it in your ideas note. Don't delete it; sometimes the timing changes.",
  },
};

/** Lesson 2.1 bands. The gate overrides the score: not yours means park it. */
export function verdictFor(total: number, isYours: boolean): Verdict {
  if (!isYours || total <= 4) return "park";
  if (total >= 8) return "post";
  return "fix";
}

/** Rubric prompt text, e.g. for a system prompt: "- interest (Interest): question 0 = No, 1 = Maybe, 2 = Yes, easily". */
export function rubricForPrompt(rubric: readonly RubricQuestion<string>[]): string {
  return rubric
    .map((q) => `- ${q.key} (${q.label}): ${q.question} 0 = ${q.answers[0]}, 1 = ${q.answers[1]}, 2 = ${q.answers[2]}.`)
    .join("\n");
}
