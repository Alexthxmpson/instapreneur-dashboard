// The audit KPIs, ported from summarise() in the instagram-audit skill's scripts/pull.py,
// so the dashboard and a member's Claude give the same numbers for the same snapshot.
// Pure functions, safe to import from client components.
import type { AccountInsights, Media, Snapshot } from "./types";

const DAY = 86_400_000;

export type Ratio = {
  num: number | null;
  den: number | null;
  /** percent, 0 to 100, or null when either side is missing */
  pct: number | null;
  /** "1,720 / 5,544 = 31.0%" or "not available" */
  maths: string;
};

export type ReelStat = {
  id: string;
  caption: string;
  timestamp: string;
  permalink?: string;
  views: number;
  reach: number | null;
  likes: number | null;
  sends: Ratio;
  saves: Ratio;
  /** (shares + saved) / reach, percent */
  sendsSaves: Ratio;
  skipRate: number | null;
  avgWatchS: number | null;
  lengthS: number | null;
  /** avg watch / length; null until the member adds the length */
  hold: Ratio | null;
};

export type Outlier = { id: string; caption: string; date: string; views: number; x: number; maths: string };

export type KpiDetail = {
  username: string;
  pulled: string;
  bio: string;
  website: string | null;
  mediaOnProfile: number | null;
  baselineWindow: string[]; // media ids counted in the baseline
  baselineNote: string;
  gap: { days: number; before: string } | null;
  outliers: Outlier[];
  momentum: { beat: number; of: number } | null;
  curiosity: Ratio;
  profileConversion: Ratio;
  nextStep: Ratio;
  reachBeyond: Ratio;
  followerReach: Ratio;
  netFollows: { follows: number; unfollows: number; net: number } | null;
  best: ReelStat | null;
  normal: ReelStat | null;
  copyrightFlags: { id: string; timestamp: string }[];
  countries: { code: string; value: number }[];
  engagedCountries: { code: string; value: number }[];
  viewsSplit: { follower: number | null; nonFollower: number | null; total: number | null };
};

/** Flat numbers, one per Rule.metric. Percent fields are 0 to 100. null means "can't say yet". */
export type KpiMetrics = {
  baseline: number | null;
  baseline_count: number;
  outlier_count: number;
  top_outlier_x: number | null;
  momentum_beat: number | null;
  curiosity_pct: number | null;
  profile_conversion_pct: number | null;
  next_step_pct: number | null;
  reach_beyond_pct: number | null;
  follower_reach_pct: number | null;
  net_follows: number | null;
  follows_30d: number | null;
  unfollows_30d: number | null;
  accounts_engaged: number | null;
  skip_gap_pts: number | null;
  best_skip_rate: number | null;
  normal_skip_rate: number | null;
  sends_saves_ratio_pct: number | null;
  best_send_rate_pct: number | null;
  best_save_rate_pct: number | null;
  normal_send_rate_pct: number | null;
  normal_save_rate_pct: number | null;
  best_hold_pct: number | null;
  normal_hold_pct: number | null;
  like_rate_pct: number | null;
  posts_last_30: number;
  posts_per_week: number;
  most_posts_one_day: number;
  days_since_last_post: number | null;
  longest_gap_days: number | null;
  stories_live: number;
  copyright_flags: number;
  followers: number | null;
  following: number | null;
  following_ratio: number | null;
};

export type Kpis = KpiMetrics & { detail: KpiDetail };

// ---------- formatting ----------

export function fmt(n: number | null | undefined, digits = 0): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "n/a";
  return n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function signed(n: number): string {
  return (n > 0 ? "+" : n < 0 ? "-" : "") + fmt(Math.abs(n));
}

export function ratio(num: number | null | undefined, den: number | null | undefined): Ratio {
  const a = num ?? null;
  const b = den ?? null;
  if (a === null || !b) return { num: a, den: b, pct: null, maths: "not available" };
  const p = (a / b) * 100;
  return { num: a, den: b, pct: p, maths: `${fmt(a)} / ${fmt(b)} = ${p.toFixed(1)}%` };
}

export function firstLine(caption: string | undefined, max = 60): string {
  return (caption || "no caption").split("\n")[0].slice(0, max);
}

// ---------- reading the raw Graph rows ----------

type Row = { total_value?: { value?: number; breakdowns?: { results?: { dimension_values: string[]; value: number }[] }[] } };

function rows(acct: AccountInsights, metric: string): Row[] | null {
  const d = acct[metric];
  return Array.isArray(d) && d.length ? (d as Row[]) : null;
}

export function total(acct: AccountInsights, metric: string): number | null {
  const d = rows(acct, metric);
  const v = d?.[0].total_value?.value;
  return typeof v === "number" ? v : null;
}

export function split(acct: AccountInsights, metric: string): Record<string, number> {
  const d = rows(acct, metric);
  const out: Record<string, number> = {};
  for (const b of d?.[0].total_value?.breakdowns ?? []) {
    for (const r of b.results ?? []) out[r.dimension_values[0]] = r.value;
  }
  return out;
}

/** Python's naive datetime from the first 19 characters, read as UTC. */
export function ts(m: { timestamp: string }): number {
  return Date.parse(m.timestamp.slice(0, 19) + "Z");
}

/** Python timedelta.days for a positive or negative difference (floor). */
function days(ms: number): number {
  return Math.floor(ms / DAY);
}

export function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const n = s.length;
  if (!n) return 0;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
}

export function isReel(m: Media): boolean {
  return m.media_product_type === "REELS" && m.insights?.views != null;
}

export function sortedMedia(snap: Snapshot): Media[] {
  return [...snap.media].sort((a, b) => ts(b) - ts(a));
}

function reelStat(m: Media): ReelStat {
  const i = m.insights;
  const reach = i.reach ?? null;
  const aw = i.ig_reels_avg_watch_time ? i.ig_reels_avg_watch_time / 1000 : null;
  const ss = i.shares != null || i.saved != null ? (i.shares ?? 0) + (i.saved ?? 0) : null;
  let hold: Ratio | null = null;
  if (aw !== null && m.length_s) {
    const p = (aw / m.length_s) * 100;
    hold = { num: aw, den: m.length_s, pct: p, maths: `${aw.toFixed(1)} s / ${fmt(m.length_s)} s = ${p.toFixed(1)}%` };
  }
  return {
    id: m.id,
    caption: firstLine(m.caption, 50),
    timestamp: m.timestamp,
    permalink: m.permalink,
    views: i.views ?? 0,
    reach,
    likes: i.likes ?? m.like_count ?? null,
    sends: ratio(i.shares, reach),
    saves: ratio(i.saved, reach),
    sendsSaves: ratio(ss, reach),
    skipRate: i.reels_skip_rate ?? null,
    avgWatchS: aw,
    lengthS: m.length_s ?? null,
    hold,
  };
}

/** The baseline window: last 15 Reels, cut at the last 60+ day gap if 5 or more are left. */
export function baselineWindow(media: Media[]): { window: Media[]; gap: { days: number; before: string } | null } {
  const reels = media.filter(isReel);
  let window = reels.slice(0, 15);
  let gap: { days: number; before: string } | null = null;
  for (let i = 1; i < window.length; i++) {
    const d = days(ts(window[i - 1]) - ts(window[i]));
    if (d >= 60 && i >= 5) {
      gap = { days: d, before: window[i - 1].timestamp.slice(0, 10) };
      window = window.slice(0, i);
      break;
    }
  }
  return { window, gap };
}

export function computeKpis(snap: Snapshot, now: Date = new Date()): Kpis {
  const p = snap.profile;
  const acct = snap.account_30d || {};
  const media = sortedMedia(snap);
  const { window, gap } = baselineWindow(media);

  let base: number | null = null;
  let note: string;
  const outliers: Outlier[] = [];
  let momentum: { beat: number; of: number } | null = null;
  let best: Media | null = null;
  let normal: Media | null = null;
  let likeRate: number | null = null;

  if (window.length >= 5) {
    const views = window.map((m) => m.insights.views as number);
    base = median(views);
    note = `Median views of your last ${window.length} Reels = ${fmt(base)}`;
    if (gap) note += ` (a gap of ${gap.days} days before ${gap.before}, so only the Reels since then count)`;
    for (const m of window) {
      const v = m.insights.views as number;
      const x = base ? v / base : 0;
      if (x >= 3) {
        outliers.push({
          id: m.id,
          caption: firstLine(m.caption),
          date: m.timestamp.slice(0, 10),
          views: v,
          x,
          maths: `${fmt(v)} / ${fmt(base)} = ${x.toFixed(1)}x`,
        });
      }
    }
    const last5 = window.slice(0, 5);
    momentum = { beat: last5.filter((m) => (m.insights.views as number) > (base as number)).length, of: last5.length };
    best = window.reduce((a, m) => ((m.insights.views as number) > (a.insights.views as number) ? m : a), window[0]);
    const rest = window.filter((m) => m !== best);
    normal = rest.length
      ? rest.reduce((a, m) =>
          Math.abs((m.insights.views as number) - (base as number)) < Math.abs((a.insights.views as number) - (base as number)) ? m : a,
        rest[0])
      : null;
    const rates = window.filter((m) => m.insights.views && m.insights.likes != null).map((m) => (m.insights.likes as number) / (m.insights.views as number) * 100);
    likeRate = rates.length ? median(rates) : null;
  } else {
    note = `Not enough Reels yet (${window.length}, need 5)`;
  }

  const reach = total(acct, "reach");
  const visits = total(acct, "profile_views");
  const fu = split(acct, "follows_and_unfollows");
  // Instagram labels follows as FOLLOWER and unfollows as NON_FOLLOWER in this breakdown.
  const follows = fu.FOLLOWER ?? null;
  const unfollows = fu.NON_FOLLOWER ?? null;
  const rsplit = split(acct, "reach");
  const vsplit = split(acct, "views");
  const taps = total(acct, "profile_links_taps");
  const engaged = total(acct, "accounts_engaged");

  const curiosity = ratio(visits, reach);
  const profileConversion = ratio(follows, visits);
  const nextStep = ratio(taps, visits);
  const reachBeyond = ratio(rsplit.NON_FOLLOWER, reach);
  const followerReach = ratio(rsplit.FOLLOWER, p.followers_count);
  const netFollows = follows !== null && unfollows !== null ? { follows, unfollows, net: follows - unfollows } : null;

  const bestStat = best && normal ? reelStat(best) : null;
  const normalStat = best && normal ? reelStat(normal) : null;

  // Rhythm
  const nowMs = now.getTime();
  const last30 = media.filter((m) => days(nowMs - ts(m)) <= 30);
  const perDay: Record<string, number> = {};
  for (const m of last30) perDay[m.timestamp.slice(0, 10)] = (perDay[m.timestamp.slice(0, 10)] ?? 0) + 1;
  const gaps: number[] = [];
  for (let i = 1; i < Math.min(media.length, 15); i++) gaps.push(days(ts(media[i - 1]) - ts(media[i])));

  const copyrightFlags = media
    .slice(0, 15)
    .filter((m) => m.media_type === "VIDEO" && !m.media_url)
    .map((m) => ({ id: m.id, timestamp: m.timestamp }));

  const topCountries = (metric: string) =>
    Object.entries(split(acct, metric))
      .map(([code, value]) => ({ code, value }))
      .sort((a, b) => b.value - a.value);

  const skipGap =
    bestStat?.skipRate != null && normalStat?.skipRate != null ? normalStat.skipRate - bestStat.skipRate : null;
  const ssRatio =
    bestStat?.sendsSaves.pct != null && normalStat?.sendsSaves.pct != null && bestStat.sendsSaves.pct > 0
      ? (normalStat.sendsSaves.pct / bestStat.sendsSaves.pct) * 100
      : null;

  const followers = p.followers_count ?? null;
  const following = p.follows_count ?? null;

  return {
    baseline: base,
    baseline_count: window.length,
    outlier_count: outliers.length,
    top_outlier_x: outliers.length ? Math.max(...outliers.map((o) => o.x)) : null,
    momentum_beat: momentum?.beat ?? null,
    curiosity_pct: curiosity.pct,
    profile_conversion_pct: profileConversion.pct,
    next_step_pct: nextStep.pct,
    reach_beyond_pct: reachBeyond.pct,
    follower_reach_pct: followerReach.pct,
    net_follows: netFollows?.net ?? null,
    follows_30d: follows,
    unfollows_30d: unfollows,
    accounts_engaged: engaged,
    skip_gap_pts: skipGap,
    best_skip_rate: bestStat?.skipRate ?? null,
    normal_skip_rate: normalStat?.skipRate ?? null,
    sends_saves_ratio_pct: ssRatio,
    best_send_rate_pct: bestStat?.sends.pct ?? null,
    best_save_rate_pct: bestStat?.saves.pct ?? null,
    normal_send_rate_pct: normalStat?.sends.pct ?? null,
    normal_save_rate_pct: normalStat?.saves.pct ?? null,
    best_hold_pct: bestStat?.hold?.pct ?? null,
    normal_hold_pct: normalStat?.hold?.pct ?? null,
    like_rate_pct: likeRate,
    posts_last_30: last30.length,
    posts_per_week: (last30.length / 30) * 7,
    most_posts_one_day: Object.values(perDay).length ? Math.max(...Object.values(perDay)) : 0,
    days_since_last_post: media.length ? days(nowMs - ts(media[0])) : null,
    longest_gap_days: gaps.length ? Math.max(...gaps) : null,
    stories_live: snap.stories_live?.length ?? 0,
    copyright_flags: copyrightFlags.length,
    followers,
    following,
    following_ratio: followers && following !== null ? following / followers : null,
    detail: {
      username: p.username,
      pulled: snap.pulled,
      bio: (p.biography || "").replace(/\n/g, " / "),
      website: p.website || null,
      mediaOnProfile: p.media_count ?? null,
      baselineWindow: window.map((m) => m.id),
      baselineNote: note,
      gap,
      outliers,
      momentum,
      curiosity,
      profileConversion,
      nextStep,
      reachBeyond,
      followerReach,
      netFollows,
      best: bestStat,
      normal: normalStat,
      copyrightFlags,
      countries: topCountries("follower_demographics"),
      engagedCountries: topCountries("engaged_audience_demographics"),
      viewsSplit: { follower: vsplit.FOLLOWER ?? null, nonFollower: vsplit.NON_FOLLOWER ?? null, total: total(acct, "views") },
    },
  };
}

// ---------- the one weakest link ----------

export type WeakLink = { id: "first-3-seconds" | "worth-passing-on" | "curiosity" | "not-enough"; title: string; why: string; maths: string };

/**
 * The instagram-audit SKILL.md order, from rule 2 (the dashboard has no profile score):
 * 2. normal Reel's skip rate 15+ points above the best Reel's: the first 3 seconds.
 * 3. normal Reel's sends + saves per reach under half the best's: not worth passing on yet.
 * 4. otherwise: curiosity.
 * These compare the account with itself. They are working rules, not Instagram facts.
 */
export function weakestLink(k: Kpis): WeakLink {
  const { best, normal } = k.detail;
  if (!best || !normal) {
    return {
      id: "not-enough",
      title: "Not enough Reels yet",
      why: "The weakest link compares your best Reel with a normal one. It needs at least 5 recent Reels with views.",
      maths: k.detail.baselineNote,
    };
  }
  if (k.skip_gap_pts !== null && k.skip_gap_pts >= 15) {
    return {
      id: "first-3-seconds",
      title: "The first 3 seconds",
      why: "More people swipe away from your normal Reels in the first seconds than from your best one. The opening is where most views are lost.",
      maths: `Skip rate: normal ${fmt(normal.skipRate, 1)}% minus best ${fmt(best.skipRate, 1)}% = ${fmt(k.skip_gap_pts, 1)} points (line: 15)`,
    };
  }
  if (k.sends_saves_ratio_pct !== null && k.sends_saves_ratio_pct < 50) {
    return {
      id: "worth-passing-on",
      title: "Worth sending or saving",
      why: "Your normal Reels get far fewer sends and saves than your best one. The content isn't something people pass on or keep yet.",
      maths: `Sends + saves per reach: normal ${normal.sendsSaves.maths}, best ${best.sendsSaves.maths}; normal is ${fmt(k.sends_saves_ratio_pct, 1)}% of best (line: 50%)`,
    };
  }
  return {
    id: "curiosity",
    title: "Curiosity",
    why: "Your posts are seen, but they don't make enough people want to see more of you. Give viewers a reason to open your profile.",
    maths: `Profile visits / accounts reached: ${k.detail.curiosity.maths}`,
  };
}

/** Plain-text summary in the same order as pull.py's summary, for the Claude export. */
export function summaryMarkdown(_snap: Snapshot, k: Kpis): string {
  const d = k.detail;
  const L: string[] = [`# Instagram numbers: @${d.username}, pulled ${d.pulled}`, ""];
  L.push(`- Followers ${fmt(k.followers)} · following ${fmt(k.following)} · posts on profile ${d.mediaOnProfile ?? "n/a"}`);
  L.push(`- Bio: ${d.bio || "(empty)"}`, `- Link: ${d.website || "none"}`, "");
  if (d.gap) L.push(`Gap of ${d.gap.days} days before ${d.gap.before}: baseline counts the ${k.baseline_count} Reels since then.`);
  L.push("", "## Your numbers");
  if (k.baseline !== null) {
    L.push(`- Baseline: median views of your last ${k.baseline_count} Reels = ${fmt(k.baseline)}`);
    for (const o of d.outliers) L.push(`  - Outlier: "${o.caption}" (${o.date}): ${o.maths}`);
    L.push(`- Momentum: ${d.momentum?.beat} of your last ${d.momentum?.of} Reels beat the baseline`);
  } else {
    L.push(`- Baseline: ${d.baselineNote}`);
  }
  L.push(`- Curiosity: profile visits / accounts reached: ${d.curiosity.maths}`);
  L.push(`- Profile conversion: follows / profile visits: ${d.profileConversion.maths}`);
  if (d.netFollows)
    L.push(`- Net follows (30 days): ${fmt(d.netFollows.follows)} follows, ${fmt(d.netFollows.unfollows)} unfollows, net ${signed(d.netFollows.net)}`);
  L.push(`- Next-step rate: link taps / profile visits: ${d.nextStep.maths} (add keyword DMs yourself)`);
  L.push(`- Reach beyond followers: ${d.reachBeyond.maths}`);
  L.push(`- Follower reach: followers reached / followers: ${d.followerReach.maths}`);
  L.push(`- Accounts engaged (30 days): ${k.accounts_engaged ?? "not available"}`);
  if (d.best && d.normal) {
    L.push("", "## Best vs normal Reel");
    for (const [label, r] of [["Best", d.best], ["Normal", d.normal]] as const) {
      L.push(`- ${label}: "${r.caption}" (${r.timestamp.slice(0, 16)}), ${fmt(r.views)} views, reach ${fmt(r.reach)}`);
      let line = `  - Sends ${r.sends.maths} · Saves ${r.saves.maths}`;
      if (r.avgWatchS !== null) line += ` · Skip rate ${r.skipRate ?? "n/a"}% · Avg watch ${r.avgWatchS.toFixed(1)} s`;
      if (r.hold) line += ` · Hold ${r.hold.maths}`;
      L.push(line);
    }
  }
  const w = weakestLink(k);
  L.push("", `Weakest link: ${w.title}. ${w.maths}`);
  L.push("", "## Rhythm",
    `- Posts in the last 30 days: ${k.posts_last_30} (${k.posts_per_week.toFixed(1)} a week)`,
    `- Most posts in one day: ${k.most_posts_one_day}`,
    `- Days since the last post: ${k.days_since_last_post ?? "n/a"}`,
    `- Longest gap between your last 15 posts: ${k.longest_gap_days ?? "n/a"} days`,
    `- Stories live right now: ${k.stories_live}`);
  if (d.copyrightFlags.length) {
    L.push("", "## Flags");
    for (const f of d.copyrightFlags)
      L.push(`- ${f.timestamp.slice(0, 16)} video has no file in the API: Instagram does this when a post contains flagged copyrighted material. Check Account Status.`);
  }
  L.push("", "Not visible to the API (send a screenshot): Account Status, highlights, pins, colours, story archive.");
  return L.join("\n") + "\n";
}
