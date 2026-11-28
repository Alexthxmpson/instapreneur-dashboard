// Reads the shared content files (content/*) that the content builder writes.
// Every reader returns something usable when a file is missing, so pages and
// prompts still work on a half-filled checkout. Server only.
import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";

const CONTENT = path.join(process.cwd(), "content");

async function read(rel: string): Promise<string | null> {
  try {
    return await fs.readFile(path.join(CONTENT, rel), "utf8");
  } catch {
    return null;
  }
}

export type Question = {
  id: string;
  text: string;
  example?: string;
  type: "text" | "choice" | "multi" | "scale";
  options?: string[];
  must: boolean;
  deep_only?: boolean;
  /** Where the dashboard can fill the answer from the data, e.g. "profile.username". */
  prefill?: string;
  branch?: Branch;
};

/** { question, any_of }: that answer matches one of the options. { flag }: a flag from `flags` is true. */
export type Cond = { question: string; any_of: string[] } | { flag: string };

/**
 * From content/onboarding.json branch_format. ask_only_if: ask only when true. skip_if: never ask when true.
 * must_if: a deep_only question joins quick mode. optional_if: a must question becomes skippable without a nudge.
 * ask_first_if: moves the question to the top of its group.
 */
export type Branch = { ask_only_if?: Cond; skip_if?: Cond; must_if?: Cond; optional_if?: Cond; ask_first_if?: Cond };

export type OnboardingFile = {
  modes?: Record<"quick" | "deep", { title: string; minutes: number; asks: string }>;
  flags?: { id: string; meaning: string }[];
  groups: { id: string; title: string; questions: Question[] }[];
};

export async function onboardingFile(): Promise<OnboardingFile> {
  const text = await read("onboarding.json");
  if (text) {
    try {
      return JSON.parse(text) as OnboardingFile;
    } catch {
      console.error("[content] onboarding.json is not valid JSON");
    }
  }
  return { groups: [] };
}

export async function principles(): Promise<string> {
  return (await read("principles.md")) ?? "";
}

export async function selling(): Promise<string> {
  return (await read("selling.md")) ?? "";
}

export type Lesson = { slug: string; title: string; summary: string; order: number; minutes: number; body: string };

/** Splits "---\nkey: value\n---\nbody". Values may be quoted. */
export function frontMatter(text: string): { data: Record<string, string>; body: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!m) return { data: {}, body: text };
  const data: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z0-9_]+):\s*(.*)$/.exec(line);
    if (kv) data[kv[1]] = kv[2].trim().replace(/^["']|["']$/g, "");
  }
  return { data, body: text.slice(m[0].length) };
}

export async function curriculum(): Promise<Lesson[]> {
  let names: string[] = [];
  try {
    names = (await fs.readdir(path.join(CONTENT, "curriculum"))).filter((n) => n.endsWith(".md"));
  } catch {
    return [];
  }
  const lessons = await Promise.all(
    names.map(async (name): Promise<Lesson> => {
      const { data, body } = frontMatter((await read(`curriculum/${name}`)) ?? "");
      const slug = name.replace(/\.md$/, "");
      return {
        slug,
        title: data.title || slug.replace(/^\d+-/, "").replace(/-/g, " "),
        summary: data.summary || "",
        order: Number.isFinite(Number.parseFloat(data.order)) ? Number(data.order) : Number.parseInt(slug, 10) || 99,
        minutes: Number(data.minutes) || 0,
        body,
      };
    }),
  );
  return lessons.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
}

export type SkillEntry = {
  name: string;
  title: string;
  what: string;
  when: string;
  command: string;
  file: string;
  status?: "ready" | "planned";
};

export async function skills(): Promise<SkillEntry[]> {
  const text = await read("skills.json");
  if (!text) return [];
  try {
    const v = JSON.parse(text);
    return Array.isArray(v) ? (v as SkillEntry[]) : [];
  } catch {
    return [];
  }
}

/** Principle ids as written in principles.md: **`profile-bio-three-lines`** */
export function principleIds(md: string): Set<string> {
  return new Set([...md.matchAll(/\*\*`([a-z0-9]+(?:-[a-z0-9]+)+)`\*\*/g)].map((m) => m[1]));
}
