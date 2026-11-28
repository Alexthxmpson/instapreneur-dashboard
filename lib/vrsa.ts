// VRSA: Virality, Recency, Style, Account size (content-vrsa in instagram-principles.md).
// Three of four: make it. Four of four: best chance. Under three: park it.
// Research mode asks "is this topic or format worth making my own version of?".
// Own-post mode asks "which of my posts should I make more of?".
// We never suggest reposting anyone's post. Safe to import from client components.
import { fmt, median, ts, isReel } from "./kpis";
import type { Media, ResearchPost } from "./types";

const DAY = 86_400_000;

export type Check = { pass: boolean | null; label: string; maths: string };
export type VrsaResult = {
  v: Check;
  r: Check;
  s: Check;
  a: Check;
  score: number; // checks passed, 0 to 4
  known: number; // checks we could answer
  verdict: "best" | "make" | "park" | "incomplete";
  verdictText: string;
};

function verdict(checks: Check[], mode: "own" | "research"): Pick<VrsaResult, "score" | "known" | "verdict" | "verdictText"> {
  const score = checks.filter((c) => c.pass === true).length;
  const known = checks.filter((c) => c.pass !== null).length;
  const make = mode === "own" ? "Make more of this: a new version of the topic or format." : "Make your own version of this topic, in your words and your footage.";
  if (score === 4) return { score, known, verdict: "best", verdictText: `4 of 4. Best chance. ${make}` };
  if (score === 3) return { score, known, verdict: "make", verdictText: `3 of 4. ${make}` };
  if (known < 4 && score + (4 - known) >= 3) {
    return { score, known, verdict: "incomplete", verdictText: `${score} of ${known} known. Fill in the missing check to decide.` };
  }
  return { score, known, verdict: "park", verdictText: `${score} of 4. Park it for now.` };
}

// ---------- research mode ----------

/** Rule of thumb from the principles: about 10% likes per view is a strong reference post. */
export const RESEARCH_LIKE_LINE = 10;
export const RESEARCH_ACCOUNT_LINE = 50_000;

export function scoreResearch(p: ResearchPost, now: Date = new Date()): VrsaResult {
  const rate = p.views && p.likes != null ? (p.likes / p.views) * 100 : null;
  const v: Check =
    rate === null
      ? { pass: null, label: "Virality", maths: "add views and likes" }
      : { pass: rate >= RESEARCH_LIKE_LINE, label: "Virality", maths: `${fmt(p.likes)} / ${fmt(p.views)} = ${rate.toFixed(1)}% likes per view (line: about ${RESEARCH_LIKE_LINE}%)` };

  let r: Check = { pass: null, label: "Recency", maths: "add the date it went up" };
  const posted = p.posted ? Date.parse(p.posted) : NaN;
  if (Number.isFinite(posted)) {
    const age = Math.floor((now.getTime() - posted) / DAY);
    // 7 days; up to 14 only with bigger numbers (we read that as 15%+ likes per view).
    const pass = age <= 7 || (age <= 14 && rate !== null && rate >= 15);
    r = { pass, label: "Recency", maths: `${age} days old (line: 7 days, 14 at most with bigger numbers)` };
  }

  const s: Check = p.style_fit
    ? { pass: p.style_fit >= 4, label: "Style fit", maths: `you rated it ${p.style_fit} of 5 (4 or 5 fits your page)` }
    : { pass: null, label: "Style fit", maths: "rate 1 to 5: would it look natural on your page?" };

  const a: Check = p.account_followers
    ? { pass: p.account_followers < RESEARCH_ACCOUNT_LINE, label: "Account size", maths: `${fmt(p.account_followers)} followers (line: under ${fmt(RESEARCH_ACCOUNT_LINE)})` }
    : { pass: null, label: "Account size", maths: "add the account's follower count" };

  return { v, r, s, a, ...verdict([v, r, s, a], "research") };
}

// ---------- own-post mode ----------

export type OwnContext = { likeRateMedian: number | null; ssRateMedian: number | null; baseline: number | null; bestFormats: string[] };

function formatOf(m: Media): string {
  return m.media_product_type === "REELS" ? "Reel" : m.media_type === "CAROUSEL_ALBUM" ? "Carousel" : m.media_type === "VIDEO" ? "Video" : "Photo";
}

function likeRate(m: Media): number | null {
  const views = m.insights?.views;
  const likes = m.insights?.likes ?? m.like_count;
  return views && likes != null ? (likes / views) * 100 : null;
}

function ssRate(m: Media): number | null {
  const views = m.insights?.views;
  if (!views || (m.insights.shares == null && m.insights.saved == null)) return null;
  return (((m.insights.shares ?? 0) + (m.insights.saved ?? 0)) / views) * 100;
}

export function ownContext(media: Media[], baseline: number | null): OwnContext {
  const withViews = media.filter((m) => m.insights?.views);
  const lr = withViews.map(likeRate).filter((x): x is number => x !== null);
  const ss = withViews.map(ssRate).filter((x): x is number => x !== null);
  const top = [...withViews].sort((a, b) => (b.insights.views ?? 0) - (a.insights.views ?? 0)).slice(0, 3);
  return {
    likeRateMedian: lr.length ? median(lr) : null,
    ssRateMedian: ss.length ? median(ss) : null,
    baseline,
    bestFormats: [...new Set(top.map(formatOf))],
  };
}

export function scoreOwn(m: Media, ctx: OwnContext, now: Date = new Date()): VrsaResult {
  const lr = likeRate(m);
  const ss = ssRate(m);
  let v: Check = { pass: null, label: "Virality", maths: "no views on this post" };
  if (lr !== null && ctx.likeRateMedian !== null) {
    const passLikes = lr >= ctx.likeRateMedian;
    const passSS = ss !== null && ctx.ssRateMedian !== null && ss >= ctx.ssRateMedian;
    v = {
      pass: passLikes || passSS,
      label: "Virality",
      maths:
        `likes per view ${lr.toFixed(1)}% vs your median ${ctx.likeRateMedian.toFixed(1)}%` +
        (ss !== null && ctx.ssRateMedian !== null ? `; sends + saves per view ${ss.toFixed(1)}% vs your median ${ctx.ssRateMedian.toFixed(1)}%` : ""),
    };
  }

  // Own posts: is the topic still current? We can't read topics, so recent posts pass
  // and older ones ask the member to judge (evergreen counts as current).
  const age = Math.floor((now.getTime() - ts(m)) / DAY);
  const r: Check =
    age <= 60
      ? { pass: true, label: "Recency", maths: `posted ${age} days ago` }
      : { pass: null, label: "Recency", maths: `posted ${age} days ago: is the topic still current, or evergreen?` };

  const s: Check = m.style_fit
    ? { pass: m.style_fit >= 4, label: "Style fit", maths: `you rated it ${m.style_fit} of 5` }
    : {
        pass: ctx.bestFormats.includes(formatOf(m)),
        label: "Style fit",
        maths: `${formatOf(m)}; your top 3 posts are ${ctx.bestFormats.join(" and ") || "n/a"} (rate it in Posts to override)`,
      };

  const views = m.insights?.views ?? null;
  const a: Check =
    views === null || !ctx.baseline
      ? { pass: null, label: "Beat your normal", maths: "no baseline yet" }
      : { pass: views > ctx.baseline, label: "Beat your normal", maths: `${fmt(views)} / ${fmt(ctx.baseline)} = ${(views / ctx.baseline).toFixed(1)}x your baseline` };

  return { v, r, s, a, ...verdict([v, r, s, a], "own") };
}

/** A prompt the member can paste into their own Claude to make an original version. */
export function makeYourVersionPrompt(p: { topic?: string; e_type?: string; notes?: string; account?: string; caption?: string }): string {
  const what = p.topic || p.caption || "this topic";
  return [
    `I saw a post that worked${p.account ? ` (from @${p.account.replace(/^@/, "")})` : ""} about: ${what}.`,
    p.e_type ? `It was mainly ${p.e_type}.` : "",
    p.notes ? `What I noticed: ${p.notes}` : "",
    "Help me make my OWN original version for my page. Do not copy the original's words, footage or structure line by line.",
    "Use my strategy and voice files if you have them. Give me: 3 hook options for the first 3 seconds, a short outline,",
    "and one reason someone would send it to a friend or save it. Keep it in my words.",
  ]
    .filter(Boolean)
    .join(" ");
}

export function isOwnScorable(m: Media): boolean {
  return Boolean(m.insights?.views) || isReel(m);
}

/** CSV columns: url,account,account_followers,views,likes,posted,style_fit,e_type,topic,notes */
export const CSV_COLUMNS = ["url", "account", "account_followers", "views", "likes", "posted", "style_fit", "e_type", "topic", "notes"] as const;

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ",") {
      out.push(cur);
      cur = "";
    } else cur += c;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

function num(s: string | undefined): number | undefined {
  if (!s) return undefined;
  const n = Number(s.replace(/[,\s]/g, "").replace(/k$/i, "000"));
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

/** Turn loose input (form or CSV row) into a ResearchPost, dropping anything odd. */
export function cleanResearch(raw: Record<string, unknown>, id: string): ResearchPost {
  const s = (k: string, max = 300) => (typeof raw[k] === "string" ? (raw[k] as string).trim().slice(0, max) : raw[k] != null ? String(raw[k]).slice(0, max) : "") || undefined;
  const fit = num(s("style_fit"));
  const e = s("e_type")?.toLowerCase();
  const posted = s("posted");
  const url = s("url", 500);
  return {
    id,
    url: url && /^https?:\/\//.test(url) ? url : undefined,
    account: s("account", 80)?.replace(/^@/, ""),
    account_followers: num(s("account_followers")),
    views: num(s("views")),
    likes: num(s("likes")),
    posted: posted && Number.isFinite(Date.parse(posted)) ? new Date(Date.parse(posted)).toISOString().slice(0, 10) : undefined,
    style_fit: fit && fit >= 1 && fit <= 5 ? (Math.round(fit) as 1 | 2 | 3 | 4 | 5) : undefined,
    e_type: e === "emotional" || e === "entertaining" || e === "educational" ? e : undefined,
    topic: s("topic", 200),
    notes: s("notes", 500),
    addedAt: new Date().toISOString(),
  };
}

export function parseResearchCsv(text: string, idFor: (i: number) => string): ResearchPost[] {
  const lines = text.replace(/\r/g, "").split("\n").filter((l) => l.trim());
  if (!lines.length) return [];
  const head = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const hasHeader = head.includes("url") || head.includes("views");
  const cols = hasHeader ? head : [...CSV_COLUMNS];
  return lines.slice(hasHeader ? 1 : 0, 501).map((line, i) => {
    const cells = parseCsvLine(line);
    const raw: Record<string, string> = {};
    cols.forEach((c, j) => (raw[c] = cells[j] ?? ""));
    return cleanResearch(raw, idFor(i));
  });
}
