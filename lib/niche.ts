import { SHARED_RULES } from "./guardrails";
import { memberInput } from "./llm";
import { NICHE_RUBRIC, type NicheKey, type Points, rubricForPrompt } from "./rubrics";
import { InputError, field, list, num, obj, oneOf, points, str } from "./validate";

export const TIME_OPTIONS = ["Under 15 minutes", "15 to 30 minutes", "30 to 60 minutes", "More than an hour"] as const;
export const FACE_OPTIONS = ["Yes", "No", "Not sure yet"] as const;
const EFFORT = ["easy", "medium", "hard"] as const;

export type NicheInput = {
  interests: string;
  skills: string;
  timePerDay: (typeof TIME_OPTIONS)[number];
  showFace: (typeof FACE_OPTIONS)[number];
  language: string;
  country: string;
  mightSell: string;
};

export type NicheOption = {
  name: string;
  pageLine: string;
  audience: string;
  postIdeas: string[];
  dailyEffort: (typeof EFFORT)[number];
  effortNote: string;
  scores: Record<NicheKey, Points>;
  total: number; // 0 to 10, sum of the five questions
};

export type NicheResult = {
  niches: NicheOption[];
  recommendation: { pick: number; reason: string };
};

export function parseNicheInput(body: unknown): NicheInput {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  return {
    interests: field(b.interests, "Your interests", 400, true),
    skills: field(b.skills, "Your skills or job", 400, true),
    timePerDay: oneOfInput(b.timePerDay, TIME_OPTIONS, "Time per day"),
    showFace: oneOfInput(b.showFace, FACE_OPTIONS, "Showing your face"),
    language: field(b.language, "Language", 60, true),
    country: field(b.country, "Country", 60, true),
    mightSell: field(b.mightSell, "What you might offer one day", 300),
  };
}

function oneOfInput<T extends string>(v: unknown, options: readonly T[], label: string): T {
  try {
    return oneOf(v, options, label);
  } catch {
    throw new InputError(`Please choose an option for: ${label}.`);
  }
}

export const NICHE_SYSTEM = `You help members of an Instagram course pick a niche for a new or small Instagram page. Members are employed adults, often parents, with little time, a phone, and no experience. They will make original content themselves, with AI only as a writing and editing helper.

Your job: suggest exactly 3 distinct niche options for this member, score each one with the course's 10-point score, then recommend one.

How to choose niches:
- Build each niche from the member's real interests, skills, job or phase of life, so they have things to say for months.
- Main niche plus angle: start broad enough that lots of people care, narrow enough that the page is clearly about one thing. "Fitness" is too wide; "home workouts for busy parents" is a page.
- Make the 3 options genuinely different (different angle or audience), not three versions of one idea.
- Respect the time they have each day. If time is short, favour niches where one idea can be filmed or written in one short session.
- If they do not want to show their face, every niche and every post idea must work as faceless original content: their hands, their screen, their voice-over, their own photos, AI-assisted visuals they made. Never other people's clips or stock footage.
- Write the audience for their language and country.
- If they named something they might offer one day, prefer niches whose audience would naturally want that later. Mention the link in plain words only.

The 10-point score. Score each niche 0, 1 or 2 on each of these five questions, from this member's point of view:
${rubricForPrompt(NICHE_RUBRIC)}
Be honest and use the whole range: not every niche gets 2s. For demand, use your general knowledge of how active the niche is on Instagram. For later offer, judge whether people in the niche commonly buy products, services or tools to solve their problems; never mention prices or amounts. For fits my life, use their time, phone-only filming and face comfort; if the niche touches their employer or family, that lowers it.

For each niche give:
- name: short niche name (max 8 words).
- pageLine: one line in the course's format: "Page about [topic] for [who]."
- audience: who the page is for, in one or two sentences: their situation, what they want, what they struggle with.
- postIdeas: exactly 5 concrete, original post ideas, each one line, each naming the format (reel, carousel or single image) and the angle. Doable on a phone by this member.
- dailyEffort: "easy", "medium" or "hard": how hard it is for THIS member to make content for it every day.
- effortNote: one sentence on why.
- scores: the five 0 to 2 scores.

recommendation.pick is the number (1, 2 or 3) of the niche with the highest total score. If two tie, pick the one this member is likely to be more excited about. recommendation.reason is two or three sentences on why that one is the best place to start for this member.

${SHARED_RULES}`;

export function nicheUserPrompt(input: NicheInput): string {
  return `Suggest and score 3 niches for this member.\n\n${memberInput({
    "Interests": input.interests,
    "Skills or job": input.skills,
    "Time per day for Instagram": input.timePerDay,
    "Comfortable showing face": input.showFace,
    "Language": input.language,
    "Country": input.country,
    "Might offer one day": input.mightSell || "Not sure yet",
  })}`;
}

const POINTS_SCHEMA = { type: "integer", enum: [0, 1, 2] };

const nicheItem = {
  type: "object",
  additionalProperties: false,
  required: ["name", "pageLine", "audience", "postIdeas", "dailyEffort", "effortNote", "scores"],
  properties: {
    name: { type: "string" },
    pageLine: { type: "string" },
    audience: { type: "string" },
    postIdeas: { type: "array", items: { type: "string" } },
    dailyEffort: { type: "string", enum: [...EFFORT] },
    effortNote: { type: "string" },
    scores: {
      type: "object",
      additionalProperties: false,
      required: NICHE_RUBRIC.map((q) => q.key),
      properties: Object.fromEntries(NICHE_RUBRIC.map((q) => [q.key, POINTS_SCHEMA])),
    },
  },
};

export const NICHE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["niches", "recommendation"],
  properties: {
    niches: { type: "array", items: nicheItem },
    recommendation: {
      type: "object",
      additionalProperties: false,
      required: ["pick", "reason"],
      properties: { pick: { type: "integer", enum: [1, 2, 3] }, reason: { type: "string" } },
    },
  },
};

export function validateNiche(raw: unknown): NicheResult {
  const r = obj(raw, "result");
  const niches = list(r.niches, 3, "niches").map((n, i): NicheOption => {
    const o = obj(n, `niches[${i}]`);
    const s = obj(o.scores, `niches[${i}].scores`);
    const scores = Object.fromEntries(NICHE_RUBRIC.map((q) => [q.key, points(s[q.key], q.key)])) as Record<
      NicheKey,
      Points
    >;
    return {
      name: str(o.name, "name"),
      pageLine: str(o.pageLine, "pageLine"),
      audience: str(o.audience, "audience"),
      postIdeas: list(o.postIdeas, 5, "postIdeas").map((p) => str(p, "postIdea")),
      dailyEffort: oneOf(o.dailyEffort, EFFORT, "dailyEffort"),
      effortNote: str(o.effortNote, "effortNote"),
      scores,
      total: Object.values(scores).reduce<number>((a, b) => a + b, 0),
    };
  });
  const rec = obj(r.recommendation, "recommendation");
  let pick = num(rec.pick, "pick");
  if (![1, 2, 3].includes(pick)) throw new Error("recommendation.pick out of range");
  // Lesson rule: pick the highest score. The model only breaks ties.
  const best = Math.max(...niches.map((n) => n.total));
  if (niches[pick - 1].total < best) pick = niches.findIndex((n) => n.total === best) + 1;
  return { niches, recommendation: { pick, reason: str(rec.reason, "reason") } };
}

export function nicheFixture(input: NicheInput): unknown {
  const faceless = input.showFace === "No";
  return {
    niches: [
      {
        name: "Quick weeknight dinners for working parents",
        pageLine: "Page about quick weeknight dinners for parents who work full time.",
        audience:
          "Parents with full-time jobs who get home tired and want a real dinner on the table in 20 minutes without a long shopping list.",
        postIdeas: [
          `Reel: one 20-minute dinner start to finish, ${faceless ? "filmed from above, hands only" : "talking to camera while you cook"}.`,
          "Carousel: 5 dinners from the same 8 pantry items.",
          "Reel: the Sunday 15-minute prep that saves you three weeknights.",
          "Single image: this week's dinner plan as a simple checklist to save.",
          "Carousel: 4 swaps that make a takeaway favourite faster at home.",
        ],
        dailyEffort: "easy",
        effortNote: "You cook anyway, so filming dinner adds little extra time.",
        scores: { interest: 2, knowHow: 2, demand: 2, laterOffer: 1, fitsLife: 2 },
      },
      {
        name: "Calm mornings with kids before work",
        pageLine: "Page about calmer school-day mornings for working parents.",
        audience:
          "Working parents with young children whose mornings feel rushed and who want simple routines that get everyone out the door on time.",
        postIdeas: [
          "Reel: our 3-step night-before routine, filmed in real time.",
          "Carousel: 6 things to set out the night before.",
          "Reel: a morning that went wrong and the one change that fixed it.",
          "Single image: a printable morning checklist for kids.",
          "Carousel: what to say when your child will not get dressed.",
        ],
        dailyEffort: "medium",
        effortNote: "Ideas are easy, but filming needs your mornings to cooperate.",
        scores: { interest: 1, knowHow: 2, demand: 2, laterOffer: 1, fitsLife: 1 },
      },
      {
        name: "Healthy lunchboxes for school and work",
        pageLine: "Page about quick, healthy lunchboxes for busy families.",
        audience: "Parents and office workers who want lunches that are quick to pack and actually get eaten.",
        postIdeas: [
          "Reel: packing 5 lunchboxes in 10 minutes.",
          "Carousel: a week of lunches from one shopping trip.",
          "Single image: the lunchbox formula, one item from each box.",
          "Reel: leftovers turned into tomorrow's lunch.",
          "Carousel: 5 lunches that still taste good cold.",
        ],
        dailyEffort: "easy",
        effortNote: "Each post is one quick filming session in the morning.",
        scores: { interest: 1, knowHow: 1, demand: 2, laterOffer: 1, fitsLife: 2 },
      },
    ],
    recommendation: {
      pick: 1,
      reason:
        "Weeknight dinners scores highest and fits your life best: you cook anyway, so content comes from what you already do. The audience is clear, and it gives you room for many ideas without running dry.",
    },
  };
}
