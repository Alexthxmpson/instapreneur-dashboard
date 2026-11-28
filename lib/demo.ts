// A made-up account for DEMO=1 (previews, screenshots, trying the app without a token).
// Every number here is synthetic. Never put a real account's data in this file.
import type { Media, Snapshot } from "./types";

const DAY = 86_400_000;

// Small seeded random so the demo looks the same on every load.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const TOPICS = [
  "15 minute lemon pasta for tired weeknights",
  "The one pan I use for everything",
  "What I cook when the fridge is almost empty",
  "Three sauces, one jar each, a whole week of dinners",
  "I tried meal prep for a month, here is what stuck",
  "Crispy rice, the mistake everyone makes",
  "Cheap groceries that taste expensive",
  "A soup my grandmother made every Sunday",
  "Stop buying this, make it in 5 minutes",
  "How I plan a week of dinners in 10 minutes",
  "The knife trick that saves me 20 minutes",
  "Dinner for four under ten euros",
  "Why your stir fry goes soggy",
  "My go-to lunch when I work from home",
  "Batch cooking beans, the lazy way",
  "Breakfast that keeps me full until 1pm",
  "The spice drawer, sorted by what you actually use",
  "Leftover rice, three ways",
  "A salad people actually ask for",
  "Freezer meals that don't taste frozen",
];

function iso(ms: number): string {
  return new Date(ms).toISOString().slice(0, 19) + "+0000";
}

function buildMedia(now: number): Media[] {
  const r = rng(42);
  const out: Media[] = [];
  // 40 posts over about 6 months, newest first, with one 21-day break around 3 months ago.
  let t = now - 2 * DAY - 3.5 * 3600_000;
  for (let i = 0; i < 40; i++) {
    const kind = i % 6 === 4 ? "CAROUSEL_ALBUM" : i === 23 || i === 37 ? "IMAGE" : "VIDEO";
    const reel = kind === "VIDEO";
    const outlier = i === 3 || i === 11 || i === 26; // a few posts that took off
    const base = 900 + i * -12 + r() * 700; // slow upward trend toward now
    const views = Math.round(outlier ? base * (3.4 + r() * 2.5) : base * (0.6 + r() * 0.9));
    const reach = Math.round(views * (0.74 + r() * 0.12));
    const likes = Math.round(views * (outlier ? 0.085 : 0.045 + r() * 0.03));
    const shares = Math.round(reach * (outlier ? 0.028 : 0.004 + r() * 0.008));
    const saved = Math.round(reach * (outlier ? 0.035 : 0.006 + r() * 0.01));
    const comments = Math.round(likes * (0.04 + r() * 0.06));
    const length = Math.round(18 + r() * 30);
    const m: Media = {
      id: `demo_${1000 + i}`,
      caption: `${TOPICS[i % TOPICS.length]}\n\nSave this for your next shop. #weeknightdinner`,
      media_type: kind,
      media_product_type: reel ? "REELS" : "FEED",
      timestamp: iso(t),
      permalink: `https://www.instagram.com/p/demo${1000 + i}/`,
      like_count: likes,
      comments_count: comments,
      // One older Reel is missing its file, which is how a copyright flag looks in the API.
      media_url: i === 9 ? undefined : `https://example.com/demo/${1000 + i}.${reel ? "mp4" : "jpg"}`,
      thumbnail_url: reel ? `https://example.com/demo/${1000 + i}-cover.jpg` : undefined,
      insights: reel
        ? {
            views,
            reach,
            likes,
            comments,
            shares,
            saved,
            total_interactions: likes + comments + shares + saved,
            ig_reels_avg_watch_time: Math.round(length * (outlier ? 0.62 : 0.32 + r() * 0.15) * 1000),
            reels_skip_rate: Math.round((outlier ? 24 + r() * 6 : 38 + r() * 14) * 10) / 10,
          }
        : {
            views: Math.round(views * 0.7),
            reach: Math.round(reach * 0.7),
            likes,
            comments,
            shares,
            saved: Math.round(saved * 1.6),
            total_interactions: likes + comments + shares + saved,
            follows: Math.round(reach * 0.004),
            profile_visits: Math.round(reach * 0.03),
          },
      // The member adds lengths in the app; the demo has a few filled in.
      length_s: reel && i < 8 ? length : undefined,
    };
    out.push(m);
    t -= (i === 12 ? 21 : 2 + Math.floor(r() * 4)) * DAY + Math.floor(r() * 8) * 3600_000;
  }
  return out;
}

function row(name: string, value: number | undefined, breakdown?: [string, Record<string, number>]) {
  const tv: Record<string, unknown> = {};
  if (value !== undefined) tv.value = value;
  if (breakdown) {
    tv.breakdowns = [
      {
        dimension_keys: [breakdown[0]],
        results: Object.entries(breakdown[1]).map(([k, v]) => ({ dimension_values: [k], value: v })),
      },
    ];
  }
  return [{ name, period: "day", title: name, total_value: tv }];
}

function snapshotAt(all: Media[], at: number, followers: number): Snapshot {
  const media = all.filter((m) => Date.parse(m.timestamp.slice(0, 19) + "Z") <= at);
  const recent = media.filter((m) => at - Date.parse(m.timestamp.slice(0, 19) + "Z") <= 30 * DAY);
  const sum = (f: (m: Media) => number) => recent.reduce((a, m) => a + f(m), 0);
  const reach = Math.round(sum((m) => m.insights.reach ?? 0) * 0.82) || 1200;
  const views = Math.round(sum((m) => m.insights.views ?? 0) * 1.25) || 1800;
  const nonFollower = Math.round(reach * 0.58);
  const visits = Math.round(reach * 0.052);
  const follows = Math.round(visits * 0.19);
  const unfollows = Math.round(follows * 0.42);
  const d = new Date(at);
  return {
    pulled: `${d.toISOString().slice(0, 10)} 06:00 UTC`,
    profile: {
      id: "demo",
      username: "demo.creator",
      name: "Demo Creator",
      biography: "Weeknight dinners in 15 minutes\nCheap, simple, no fancy kit\nFree weekly meal plan below",
      website: "https://example.com/meal-plan",
      followers_count: followers,
      follows_count: 412,
      media_count: media.length,
    },
    media,
    account_30d: {
      reach: row("reach", reach, ["follow_type", { NON_FOLLOWER: nonFollower, FOLLOWER: reach - nonFollower }]),
      views: row("views", views, ["follow_type", { NON_FOLLOWER: Math.round(views * 0.55), FOLLOWER: Math.round(views * 0.45) }]),
      profile_views: row("profile_views", visits),
      accounts_engaged: row("accounts_engaged", Math.round(reach * 0.07)),
      total_interactions: row("total_interactions", sum((m) => m.insights.total_interactions ?? 0)),
      follows_and_unfollows: row("follows_and_unfollows", undefined, ["follow_type", { FOLLOWER: follows, NON_FOLLOWER: unfollows }]),
      profile_links_taps: row("profile_links_taps", Math.round(visits * 0.06), ["contact_button_type", {}]),
      follower_demographics: row("follower_demographics", undefined, ["country", { NL: Math.round(followers * 0.41), BE: Math.round(followers * 0.14), DE: Math.round(followers * 0.09), GB: Math.round(followers * 0.07), US: Math.round(followers * 0.05) }]),
      engaged_audience_demographics: row("engaged_audience_demographics", undefined, ["country", { NL: 310, BE: 96, DE: 51, GB: 40 }]),
    },
    stories_live: [{ id: "demo_story_1", timestamp: iso(at - 5 * 3600_000), media_type: "IMAGE" }],
  };
}

/** Weekly demo snapshots, oldest first; the last one is "today". */
export function demoSnapshots(now: Date = new Date()): { date: string; snap: Snapshot }[] {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 6);
  const all = buildMedia(today);
  const out: { date: string; snap: Snapshot }[] = [];
  for (let w = 8; w >= 0; w--) {
    const at = today - w * 7 * DAY;
    out.push({ date: new Date(at).toISOString().slice(0, 10), snap: snapshotAt(all, at, 8420 - w * 61) });
  }
  return out;
}

export function isDemo(): boolean {
  return process.env.DEMO === "1" || process.env.DEMO === "true";
}
