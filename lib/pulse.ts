// Weekly review notes (pulse-log.json). Server only.
import "server-only";
import { readJSON, writeJSON } from "./store";

export type PulseEntry = {
  date: string; // YYYY-MM-DD
  top: string[]; // what the top 2 posts share
  change: string; // the one change for next week
  test: string; // the one test for next week
  note?: string;
  baseline: number | null;
  createdAt: string;
};

const KEY = "pulse-log.json";

export async function readPulse(): Promise<PulseEntry[]> {
  return (await readJSON<PulseEntry[]>(KEY)) ?? [];
}

export async function addPulse(e: PulseEntry): Promise<void> {
  const list = await readPulse();
  await writeJSON(KEY, [e, ...list.filter((x) => x.date !== e.date)].slice(0, 200));
}
