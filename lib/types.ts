// Shared shapes for the dashboard. Safe to import from client components.
// The snapshot shape matches what scripts/pull.py in the instagram-audit skill writes,
// so a member's Claude and the dashboard read the same files.

export type MediaInsights = {
  views?: number;
  reach?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  saved?: number;
  total_interactions?: number;
  follows?: number;
  profile_visits?: number;
  ig_reels_avg_watch_time?: number; // milliseconds
  reels_skip_rate?: number; // percent, 0 to 100
};

export type Media = {
  id: string;
  caption?: string;
  media_type: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  media_product_type?: "FEED" | "REELS" | "STORY" | "AD";
  timestamp: string; // ISO, e.g. 2026-11-13T10:18:00+0000
  permalink?: string;
  like_count?: number;
  comments_count?: number;
  media_url?: string; // missing on a video = flagged copyrighted material
  thumbnail_url?: string; // a video's cover image, far lighter than the file
  insights: MediaInsights;
  // Added by the member in the dashboard, never by the API:
  length_s?: number;
  pillar?: string;
  style_fit?: 1 | 2 | 3 | 4 | 5;
};

export type Profile = {
  id?: string;
  username: string;
  name?: string;
  biography?: string;
  website?: string;
  followers_count?: number;
  follows_count?: number;
  media_count?: number;
  profile_picture_url?: string;
};

/** Graph API insight rows are kept raw; lib/kpis.ts reads them. */
export type AccountInsights = Record<string, unknown>;

export type Snapshot = {
  pulled: string; // "2026-11-27 07:34 UTC"
  profile: Profile;
  media: Media[];
  account_30d: AccountInsights;
  stories_live: { id: string; timestamp: string; media_type: string }[];
};

export type TokenRecord = {
  token: string;
  userId?: string; // only for a Facebook-login token
  savedAt: string; // ISO
  refreshedAt?: string;
  expiresAt?: string; // ISO, about 60 days after the last refresh
};

/** One answer per onboarding question id from content/onboarding.json. */
export type OnboardingAnswers = {
  mode: "quick" | "deep";
  answers: Record<string, string | string[]>;
  updatedAt: string;
};

/** A post someone else made that the member logs as research (VRSA research mode). */
export type ResearchPost = {
  id: string;
  url?: string;
  account?: string;
  account_followers?: number;
  views?: number;
  likes?: number;
  posted?: string; // ISO date
  style_fit?: 1 | 2 | 3 | 4 | 5;
  e_type?: "emotional" | "entertaining" | "educational";
  topic?: string;
  notes?: string;
  addedAt: string;
};

export type Rule = {
  id: string;
  metric: string; // a key of Kpis
  op: "<" | "<=" | ">" | ">=" | "==";
  value: number;
  applies_to?: ("personal" | "theme" | "business" | "starting" | "established")[];
  finding: string; // what it means, plain words, may use {value}
  fix: string; // one concrete action
  principle_ids: string[];
  priority: number; // 1 = account risk, 2 = weakest link, 3 = cheap fix
};
