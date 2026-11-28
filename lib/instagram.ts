// Read-only Instagram Graph client, ported from pull.py in the instagram-audit skill.
// It only reads. It never posts, likes, follows, comments or sends anything.
// Server only.
import "server-only";
import { readJSON, writeJSON } from "./store";
import type { Media, MediaInsights, Snapshot, TokenRecord } from "./types";

const API = "v27.0";
const REEL_METRICS = "views,reach,likes,comments,shares,saved,total_interactions,ig_reels_avg_watch_time";
const FEED_METRICS = "views,reach,likes,comments,shares,saved,total_interactions,follows,profile_visits";
const MEDIA_FIELDS = "id,caption,media_type,media_product_type,timestamp,permalink,like_count,comments_count,media_url,thumbnail_url";
const TOKEN_KEY = "token.json";
const DAY = 86_400_000;

export class InstagramError extends Error {}

type Json = Record<string, unknown> & { error?: { message?: string } };

export class Graph {
  readonly base: string;
  readonly me: string;
  constructor(private token: string, userId?: string) {
    if (token.startsWith("IG")) {
      this.base = `https://graph.instagram.com/${API}`;
      this.me = "me";
    } else {
      if (!userId) throw new InstagramError("A Facebook token (EAA...) also needs INSTAGRAM_USER_ID.");
      this.base = `https://graph.facebook.com/${API}`;
      this.me = userId;
    }
  }

  async get(path: string, q: Record<string, string | number> = {}): Promise<Json> {
    const params = new URLSearchParams({ ...Object.fromEntries(Object.entries(q).map(([k, v]) => [k, String(v)])), access_token: this.token });
    try {
      const res = await fetch(`${this.base}/${path}?${params}`, {
        headers: { "User-Agent": "instapreneur-dashboard/1.0" },
        cache: "no-store",
        signal: AbortSignal.timeout(60_000),
      });
      try {
        return (await res.json()) as Json;
      } catch {
        return { error: { message: `HTTP ${res.status}` } };
      }
    } catch (err) {
      return { error: { message: (err as Error).message } };
    }
  }
}

type InsightRow = { name: string; values?: { value?: unknown }[]; total_value?: { value?: unknown } };

function insightValues(resp: Json): MediaInsights {
  const out: Record<string, unknown> = {};
  for (const d of (resp.data as InsightRow[] | undefined) ?? []) {
    const v = (d.values ?? [{}])[0]?.value;
    out[d.name] = v !== undefined && v !== null ? v : d.total_value?.value;
  }
  return out as MediaInsights;
}

/** Profile check only: is the token good, and whose account is it? */
export async function testToken(token: string, userId?: string): Promise<{ ok: true; username: string; followers?: number } | { ok: false; error: string }> {
  try {
    const g = new Graph(token, userId);
    const prof = await g.get(g.me, { fields: "username,followers_count" });
    if (prof.error) return { ok: false, error: `Instagram said: ${prof.error.message ?? "unknown error"}` };
    return { ok: true, username: String(prof.username), followers: prof.followers_count as number | undefined };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

export async function pull(g: Graph, limit = 50): Promise<Snapshot> {
  let prof = await g.get(g.me, { fields: "username,name,biography,website,followers_count,follows_count,media_count,profile_picture_url" });
  if (prof.error) prof = await g.get(g.me, { fields: "username,name,biography,followers_count,follows_count,media_count" });
  if (prof.error) throw new InstagramError(`Instagram said: ${prof.error.message}. Check the token in Settings.`);

  const media = (((await g.get(`${g.me}/media`, { fields: MEDIA_FIELDS, limit })).data as Media[] | undefined) ?? []).map((m) => ({ ...m, insights: {} as MediaInsights }));
  // A few at a time keeps us well inside Instagram's rate limit.
  for (let i = 0; i < media.length; i += 5) {
    await Promise.all(
      media.slice(i, i + 5).map(async (m) => {
        const reel = m.media_product_type === "REELS";
        let r = await g.get(`${m.id}/insights`, { metric: reel ? REEL_METRICS : FEED_METRICS });
        if (r.error) r = await g.get(`${m.id}/insights`, { metric: "reach,likes,comments,shares,saved" });
        m.insights = insightValues(r);
        if (reel) {
          const s = await g.get(`${m.id}/insights`, { metric: "reels_skip_rate" });
          if (s.data) Object.assign(m.insights, insightValues(s));
        }
      }),
    );
  }

  const now = Math.floor(Date.now() / 1000);
  const since = now - 30 * 86400;
  const acct: Record<string, unknown> = {};
  const totals: [string, Record<string, string>][] = [
    ["reach", { breakdown: "follow_type" }],
    ["views", { breakdown: "follow_type" }],
    ["profile_views", {}],
    ["accounts_engaged", {}],
    ["total_interactions", {}],
    ["follows_and_unfollows", { breakdown: "follow_type" }],
    ["profile_links_taps", { breakdown: "contact_button_type" }],
  ];
  await Promise.all(
    totals.map(async ([metric, extra]) => {
      const r = await g.get(`${g.me}/insights`, { metric, period: "day", metric_type: "total_value", since, until: now, ...extra });
      acct[metric] = r.data ?? { error: r.error?.message };
    }),
  );
  for (const metric of ["follower_demographics", "engaged_audience_demographics"]) {
    const r = await g.get(`${g.me}/insights`, { metric, period: "lifetime", metric_type: "total_value", timeframe: "this_month", breakdown: "country" });
    acct[metric] = r.data ?? { error: r.error?.message };
  }
  const stories = ((await g.get(`${g.me}/stories`, { fields: "id,timestamp,media_type" })).data as Snapshot["stories_live"] | undefined) ?? [];

  const d = new Date();
  const pulled = `${d.toISOString().slice(0, 10)} ${d.toISOString().slice(11, 16)} UTC`;
  return { pulled, profile: prof as unknown as Snapshot["profile"], media, account_30d: acct, stories_live: stories };
}

// ---------- token ----------

/** The stored token, seeded from INSTAGRAM_TOKEN on first use. */
export async function getToken(): Promise<TokenRecord | null> {
  const rec = await readJSON<TokenRecord>(TOKEN_KEY);
  if (rec?.token) return rec;
  const env = process.env.INSTAGRAM_TOKEN?.trim();
  if (!env) return null;
  const seeded: TokenRecord = {
    token: env,
    userId: process.env.INSTAGRAM_USER_ID?.trim() || undefined,
    savedAt: new Date().toISOString(),
    expiresAt: env.startsWith("IG") ? new Date(Date.now() + 60 * DAY).toISOString() : undefined,
  };
  await writeJSON(TOKEN_KEY, seeded);
  return seeded;
}

export async function saveToken(token: string, userId?: string): Promise<TokenRecord> {
  const now = new Date();
  const rec: TokenRecord = {
    token: token.trim(),
    userId: userId?.trim() || undefined,
    savedAt: now.toISOString(),
    expiresAt: token.trim().startsWith("IG") ? new Date(now.getTime() + 60 * DAY).toISOString() : undefined,
  };
  await writeJSON(TOKEN_KEY, rec);
  return rec;
}

export function tokenAgeMs(rec: TokenRecord): number {
  return Date.now() - Date.parse(rec.refreshedAt ?? rec.savedAt);
}

export function daysLeft(rec: TokenRecord): number | null {
  if (!rec.expiresAt) return null;
  return Math.floor((Date.parse(rec.expiresAt) - Date.now()) / DAY);
}

/**
 * Instagram Login tokens last 60 days and can be refreshed once they are 24 hours old.
 * Facebook tokens are skipped. minAgeMs lets the daily cron refresh less often.
 */
export async function refreshToken(rec: TokenRecord, minAgeMs = DAY): Promise<{ rec: TokenRecord; refreshed: boolean; note: string }> {
  if (!rec.token.startsWith("IG")) return { rec, refreshed: false, note: "Facebook tokens are not refreshed here." };
  if (tokenAgeMs(rec) < minAgeMs) return { rec, refreshed: false, note: "The token is too new to refresh yet." };
  const url = `https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(rec.token)}`;
  try {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(30_000) });
    const j = (await res.json()) as { access_token?: string; error?: { message?: string } };
    if (!j.access_token) return { rec, refreshed: false, note: `Instagram said: ${j.error?.message ?? `HTTP ${res.status}`}` };
    const now = new Date();
    const next: TokenRecord = { ...rec, token: j.access_token, refreshedAt: now.toISOString(), expiresAt: new Date(now.getTime() + 60 * DAY).toISOString() };
    await writeJSON(TOKEN_KEY, next);
    return { rec: next, refreshed: true, note: "Refreshed for another 60 days." };
  } catch (err) {
    return { rec, refreshed: false, note: (err as Error).message };
  }
}

export function maskToken(t: string): string {
  return t.length > 12 ? `${t.slice(0, 6)}...${t.slice(-4)}` : "set";
}
