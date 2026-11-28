// The member's own context for prompts: onboarding answers, strategy files and
// a short summary of their latest numbers. Server only.
import "server-only";
import { readJSON, readText, writeText } from "../store";
import { summaryMarkdown } from "../kpis";
import { latestKpis, latestSnapshot } from "../snapshots";
import type { OnboardingAnswers } from "../types";
import { onboardingFile } from "./content";

export const STRATEGY_FILES = ["strategy.md", "voice.md", "dos-and-donts.md"] as const;
export type StrategyFile = (typeof STRATEGY_FILES)[number];

export function isStrategyFile(v: unknown): v is StrategyFile {
  return typeof v === "string" && (STRATEGY_FILES as readonly string[]).includes(v);
}

export async function readStrategy(): Promise<Record<StrategyFile, string>> {
  const texts = await Promise.all(STRATEGY_FILES.map((f) => readText(`strategy/${f}`)));
  return Object.fromEntries(STRATEGY_FILES.map((f, i) => [f, texts[i] ?? ""])) as Record<StrategyFile, string>;
}

export async function writeStrategy(file: StrategyFile, text: string): Promise<void> {
  await writeText(`strategy/${file}`, text, "text/markdown");
}

export async function readOnboarding(): Promise<OnboardingAnswers | null> {
  return readJSON<OnboardingAnswers>("onboarding.json");
}

/** Answers as "Question: answer" lines, in question order. Skipped and empty answers are left out. */
export async function onboardingForPrompt(): Promise<string> {
  const saved = await readOnboarding();
  if (!saved) return "";
  const file = await onboardingFile();
  const lines: string[] = [];
  const seen = new Set<string>();
  for (const g of file.groups) {
    for (const q of g.questions) {
      seen.add(q.id);
      const a = saved.answers[q.id];
      const text = Array.isArray(a) ? a.join(", ") : (a ?? "");
      if (text.trim()) lines.push(`${q.text} -> ${text.trim()}`);
    }
  }
  // Answers whose question was removed from the file still count.
  for (const [id, a] of Object.entries(saved.answers)) {
    if (seen.has(id)) continue;
    const text = Array.isArray(a) ? a.join(", ") : a;
    if (text.trim()) lines.push(`${id} -> ${text.trim()}`);
  }
  return lines.join("\n");
}

/** The data builder's summary of the latest snapshot (same text as the Claude export). */
export async function kpiSummary(): Promise<string> {
  try {
    const latest = await latestKpis();
    return latest ? summaryMarkdown(latest.snap, latest.kpis) : "";
  } catch (err) {
    console.error("[ai] kpi summary failed", err);
    return "";
  }
}

/** Facts the onboarding can read from the data: flags and prefills. */
export async function onboardingFacts(): Promise<{ justStarting: boolean | null; prefill: Record<string, string> }> {
  const latest = await latestSnapshot().catch(() => null);
  if (!latest) return { justStarting: null, prefill: {} };
  const { profile, media } = latest.snap;
  const oldest = media.reduce((min, m) => Math.min(min, Date.parse(m.timestamp) || min), Date.now());
  const count = profile.media_count ?? media.length;
  return {
    justStarting: count < 9 || Date.now() - oldest < 90 * 864e5,
    prefill: { "profile.username": profile.username ? `@${profile.username}` : "" },
  };
}
