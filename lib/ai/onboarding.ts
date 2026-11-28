// Which onboarding questions to ask, in which order, for a mode and the answers
// so far. Pure functions, safe in client components.
import type { Cond, OnboardingFile, Question } from "./content";

export type Answers = Record<string, string | string[]>;
export type Flags = Record<string, boolean>;
export type Step = { q: Question; groupTitle: string; important: boolean };

function matches(c: Cond, answers: Answers, flags: Flags): boolean {
  if ("flag" in c) return Boolean(flags[c.flag]);
  const a = answers[c.question];
  const picked = Array.isArray(a) ? a : a ? [a] : [];
  return picked.some((p) => c.any_of.includes(p));
}

/** The questions to ask, in order. `important` = a must-have the member should not skip lightly. */
export function steps(file: OnboardingFile, mode: "quick" | "deep", answers: Answers, flags: Flags): Step[] {
  const out: Step[] = [];
  for (const g of file.groups) {
    const qs = [...g.questions].sort((a, b) => {
      const fa = a.branch?.ask_first_if && matches(a.branch.ask_first_if, answers, flags) ? 0 : 1;
      const fb = b.branch?.ask_first_if && matches(b.branch.ask_first_if, answers, flags) ? 0 : 1;
      return fa - fb; // stable: keeps file order otherwise
    });
    for (const q of qs) {
      const b = q.branch ?? {};
      if (b.skip_if && matches(b.skip_if, answers, flags)) continue;
      if (b.ask_only_if && !matches(b.ask_only_if, answers, flags)) continue;
      const must = q.must || Boolean(b.must_if && matches(b.must_if, answers, flags));
      if (mode === "quick" && !must) continue;
      const optional = Boolean(b.optional_if && matches(b.optional_if, answers, flags));
      out.push({ q, groupTitle: g.title, important: must && !optional });
    }
  }
  return out;
}

/**
 * just_starting: from the data when there is a snapshot, otherwise a rough read of the
 * posting history answer ("not started", "2 months", "a few weeks").
 */
export function flagsFor(answers: Answers, fromData: boolean | null): Flags {
  if (fromData !== null) return { just_starting: fromData };
  const h = String(answers.posting_history ?? "").toLowerCase();
  const early =
    /not (yet|started)|haven'?t|never|just start|brand new|no posts|\bweeks?\b|\b(1|2|one|two) months?\b|a month|few days/.test(h);
  return { just_starting: Boolean(h) && early };
}

export function answered(a: string | string[] | undefined): boolean {
  return Array.isArray(a) ? a.length > 0 : typeof a === "string" && a.trim().length > 0;
}
