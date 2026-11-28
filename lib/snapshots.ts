// Daily snapshots in the store (snapshots/YYYY-MM-DD.json), with the member's own notes
// (length, pillar, style fit) merged into each post. DEMO=1 serves lib/demo.ts instead.
// Server only.
//
// Speed: latestSnapshot, latestKpis and trend are each kept whole in the Next data
// cache, so a warm page is one cache read instead of five to fifteen Blob calls. They
// are tagged with the store tags of what they read (the snapshots folder, the notes,
// the onboarding answers), so any write to those through lib/store.ts expires them.
import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { demoSnapshots, isDemo } from "./demo";
import { Graph, getToken, InstagramError, pull, refreshToken } from "./instagram";
import { computeKpis, type Kpis } from "./kpis";
import { accountTags, routeAnswer } from "./rules";
import { keyTag, listKeys, listTag, readJSON, writeJSON } from "./store";
import type { Media, OnboardingAnswers, Snapshot } from "./types";

const DAY = 86_400_000;
const NOTES_KEY = "media-notes.json";
const ONBOARDING_KEY = "onboarding.json";
const TTL_S = 3600;
// A new or changed snapshot file always expires the folder listing tag too.
const SNAP_TAGS = [listTag("snapshots/"), keyTag(NOTES_KEY)];

export type MediaNote = { length_s?: number; pillar?: string; style_fit?: 1 | 2 | 3 | 4 | 5 };
export type Dated = { date: string; snap: Snapshot };

export async function readNotes(): Promise<Record<string, MediaNote>> {
  return (await readJSON<Record<string, MediaNote>>(NOTES_KEY)) ?? {};
}

export async function saveNote(id: string, note: MediaNote): Promise<void> {
  const notes = { ...(await readNotes()) };
  const clean: MediaNote = {};
  if (note.length_s && note.length_s > 0 && note.length_s < 3600) clean.length_s = Math.round(note.length_s);
  if (note.pillar?.trim()) clean.pillar = note.pillar.trim().slice(0, 60);
  if (note.style_fit && note.style_fit >= 1 && note.style_fit <= 5) clean.style_fit = note.style_fit;
  notes[id] = clean;
  await writeJSON(NOTES_KEY, notes);
}

function withNotes(snap: Snapshot, notes: Record<string, MediaNote>): Snapshot {
  return {
    ...snap,
    media: snap.media.map((m): Media => ({ ...m, ...(notes[m.id] ?? {}), insights: m.insights ?? {} })),
  };
}

async function storedDates(): Promise<string[]> {
  return (await listKeys("snapshots/"))
    .map((k) => k.match(/snapshots\/(\d{4}-\d{2}-\d{2})\.json$/)?.[1])
    .filter((d): d is string => Boolean(d));
}

async function load(date: string, notes: Record<string, MediaNote>): Promise<Dated | null> {
  const snap = await readJSON<Snapshot>(`snapshots/${date}.json`);
  return snap ? { date, snap: withNotes(snap, notes) } : null;
}

async function latestSnapshotRaw(): Promise<Dated | null> {
  const notes = await readNotes();
  if (isDemo()) {
    const d = demoSnapshots().at(-1)!;
    return { date: d.date, snap: withNotes(d.snap, notes) };
  }
  const dates = await storedDates();
  for (let i = dates.length - 1; i >= 0; i--) {
    const d = await load(dates[i], notes);
    if (d) return d;
  }
  return null;
}

/** The newest snapshot at least 7 days older than `date`, for week-on-week deltas. */
export async function previousSnapshot(date: string): Promise<Dated | null> {
  const notes = await readNotes();
  const cutoff = Date.parse(date) - 7 * DAY;
  if (isDemo()) {
    const prev = demoSnapshots().filter((d) => Date.parse(d.date) <= cutoff).at(-1);
    return prev ? { date: prev.date, snap: withNotes(prev.snap, notes) } : null;
  }
  const dates = (await storedDates()).filter((d) => Date.parse(d) <= cutoff);
  return dates.length ? load(dates.at(-1)!, notes) : null;
}

export const latestSnapshot = cache(
  unstable_cache(latestSnapshotRaw, ["snap-latest"], { tags: SNAP_TAGS, revalidate: TTL_S }),
);

export type TrendPoint = { date: string; baseline: number | null; followers: number | null; curiosity: number | null; followerReach: number | null; netFollows: number | null };

async function trendRaw(weeks: number): Promise<TrendPoint[]> {
  const notes = await readNotes();
  let picked: Dated[];
  if (isDemo()) {
    picked = demoSnapshots().slice(-weeks);
  } else {
    const dates = await storedDates();
    const chosen: string[] = [];
    let next = Infinity;
    for (let i = dates.length - 1; i >= 0 && chosen.length < weeks; i--) {
      const t = Date.parse(dates[i]);
      if (t <= next) {
        chosen.unshift(dates[i]);
        next = t - 7 * DAY;
      }
    }
    picked = (await Promise.all(chosen.map((d) => load(d, notes)))).filter((d): d is Dated => Boolean(d));
  }
  return picked.map(({ date, snap }) => {
    const k = computeKpis(snap, new Date(Date.parse(date) + 12 * 3600_000));
    return { date, baseline: k.baseline, followers: k.followers, curiosity: k.curiosity_pct, followerReach: k.follower_reach_pct, netFollows: k.net_follows };
  });
}

const trendCached = cache(unstable_cache(trendRaw, ["snap-trend"], { tags: SNAP_TAGS, revalidate: TTL_S }));

/** One point a week over the last `weeks` weeks (fewer reads than every day). */
export function trend(weeks = 12): Promise<TrendPoint[]> {
  return trendCached(weeks);
}

export type LatestKpis = { date: string; snap: Snapshot; kpis: Kpis; prev: Kpis | null; prevDate: string | null; tags: string[] };

async function latestKpisRaw(): Promise<LatestKpis | null> {
  const latest = await latestSnapshot();
  if (!latest) return null;
  const [prev, onboarding] = await Promise.all([previousSnapshot(latest.date), readJSON<OnboardingAnswers>(ONBOARDING_KEY)]);
  return {
    tags: accountTags(latest.snap, routeAnswer(onboarding)),
    date: latest.date,
    snap: latest.snap,
    kpis: computeKpis(latest.snap),
    prev: prev ? computeKpis(prev.snap, new Date(Date.parse(prev.date) + 12 * 3600_000)) : null,
    prevDate: prev?.date ?? null,
  };
}

export const latestKpis = cache(
  unstable_cache(latestKpisRaw, ["snap-kpis"], { tags: [...SNAP_TAGS, keyTag(ONBOARDING_KEY)], revalidate: TTL_S }),
);

export async function saveSnapshot(snap: Snapshot): Promise<string> {
  const date = snap.pulled.slice(0, 10);
  await writeJSON(`snapshots/${date}.json`, snap);
  return date;
}

/** Pull now and save today's snapshot. The cron passes refreshAfterMs to refresh the token first. */
export async function pullAndSave(opts: { refreshAfterMs?: number } = {}): Promise<{ date: string; posts: number; username: string; tokenNote?: string }> {
  if (isDemo()) {
    const d = demoSnapshots().at(-1)!;
    return { date: d.date, posts: d.snap.media.length, username: d.snap.profile.username, tokenNote: "Demo mode: nothing was pulled." };
  }
  let rec = await getToken();
  if (!rec) throw new InstagramError("No Instagram token yet. Add one in Setup.");
  let tokenNote: string | undefined;
  if (opts.refreshAfterMs !== undefined) {
    const r = await refreshToken(rec, opts.refreshAfterMs);
    rec = r.rec;
    tokenNote = r.note;
  }
  const snap = await pull(new Graph(rec.token, rec.userId));
  const date = await saveSnapshot(snap);
  return { date, posts: snap.media.length, username: snap.profile.username, tokenNote };
}
