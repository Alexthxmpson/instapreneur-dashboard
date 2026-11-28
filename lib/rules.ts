// Deterministic fixes: content/rules.json checked against the KPIs. Same numbers, same answer.
// Safe to import from client components.
import rulesJson from "@/content/rules.json";
import { fmt, ts, type KpiMetrics, type Kpis } from "./kpis";
import type { OnboardingAnswers, Rule, Snapshot } from "./types";

export const RULES = rulesJson as unknown as Rule[];

export type Fix = {
  rule: Rule;
  value: number;
  /** how far past the line, relative to the line (0.5 = 50 percent past it) */
  distance: number;
  finding: string;
  fix: string;
};

function hit(op: Rule["op"], a: number, b: number): boolean {
  switch (op) {
    case "<":
      return a < b;
    case "<=":
      return a <= b;
    case ">":
      return a > b;
    case ">=":
      return a >= b;
    case "==":
      return a === b;
  }
}

function fill(text: string, value: number): string {
  const shown = Number.isInteger(value) ? fmt(value) : fmt(value, 1);
  return text.replace(/\{value\}/g, shown);
}

/**
 * Which kind of account this is, for Rule.applies_to:
 * "starting" (under 9 posts, or the oldest post is under 90 days old) or "established",
 * plus the route from onboarding: "personal", "theme" or "business" (none when not sure yet).
 */
export function accountTags(snap: Snapshot, route?: string | string[] | null): string[] {
  const posts = snap.profile.media_count ?? snap.media.length;
  const oldest = snap.media.length ? Math.min(...snap.media.map(ts)) : Date.now();
  const tags = [posts < 9 || Date.now() - oldest < 90 * 86_400_000 ? "starting" : "established"];
  const r = (Array.isArray(route) ? route[0] : route ?? "").toLowerCase();
  if (r.startsWith("personal")) tags.push("personal");
  else if (r.startsWith("theme") || r.startsWith("faceless")) tags.push("theme"); // faceless page = original-content theme route
  else if (r.startsWith("business")) tags.push("business");
  return tags;
}

/**
 * Every rule that fires, ranked by priority, then by distance from its line.
 * Rules come in tiers per metric with the more severe one first in the file,
 * so only the first match for each metric counts.
 * A rule with applies_to fires only when the account has one of those tags.
 */
export function evaluate(k: Kpis, opts: { tags?: string[]; rules?: Rule[] } = {}): Fix[] {
  const out: Fix[] = [];
  const seen = new Set<string>();
  for (const rule of opts.rules ?? RULES) {
    if (seen.has(rule.metric)) continue;
    if (rule.applies_to?.length && !rule.applies_to.some((t) => opts.tags?.includes(t))) continue;
    const v = (k as unknown as Record<string, unknown>)[rule.metric as keyof KpiMetrics];
    if (typeof v !== "number" || !Number.isFinite(v)) continue;
    if (!hit(rule.op, v, rule.value)) continue;
    seen.add(rule.metric);
    out.push({
      rule,
      value: v,
      distance: Math.abs(v - rule.value) / Math.max(Math.abs(rule.value), 1),
      finding: fill(rule.finding, v),
      fix: fill(rule.fix, v),
    });
  }
  return out.sort((a, b) => a.rule.priority - b.rule.priority || b.distance - a.distance);
}

export function topFixes(k: Kpis, n = 3, tags?: string[]): Fix[] {
  return evaluate(k, { tags }).slice(0, n);
}

export function routeAnswer(o: OnboardingAnswers | null): string | string[] | null {
  return o?.answers?.route ?? null;
}

export const rulesAreStub = RULES.length > 0 && RULES.every((r) => r.id.startsWith("_stub"));
