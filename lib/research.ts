// The member's VRSA research log (vrsa/research.json). Server only.
import "server-only";
import { randomUUID } from "node:crypto";
import { readJSON, writeJSON } from "./store";
import type { ResearchPost } from "./types";
import { cleanResearch, parseResearchCsv } from "./vrsa";

const KEY = "vrsa/research.json";
const MAX = 1000;

export async function readResearch(): Promise<ResearchPost[]> {
  return (await readJSON<ResearchPost[]>(KEY)) ?? [];
}

export async function addResearch(raw: Record<string, unknown>): Promise<ResearchPost> {
  const list = await readResearch();
  const post = cleanResearch(raw, randomUUID().slice(0, 12));
  await writeJSON(KEY, [post, ...list].slice(0, MAX));
  return post;
}

export async function addResearchCsv(text: string): Promise<number> {
  const list = await readResearch();
  const rows = parseResearchCsv(text, () => randomUUID().slice(0, 12)).filter((p) => p.topic || p.url || p.views);
  await writeJSON(KEY, [...rows, ...list].slice(0, MAX));
  return rows.length;
}

export async function removeResearch(id: string): Promise<void> {
  const list = await readResearch();
  await writeJSON(KEY, list.filter((p) => p.id !== id));
}
