import { Cover, MiniThumb } from "@/components/dash/Media";
import PostNotes from "@/components/dash/PostNotes";
import { formatOf, NoData, PageHead, Panel } from "@/components/dash/ui";
import { IconChevron } from "@/components/dash/icons";
import { firstLine, fmt, ratio, sortedMedia } from "@/lib/kpis";
import { latestKpis } from "@/lib/snapshots";
import type { Media } from "@/lib/types";

export const dynamic = "force-dynamic";

type Ranked = { m: Media; x: number | null; old: boolean };

function pct(p: number | null): string {
  return p === null ? "n/a" : `${p.toFixed(1)}%`;
}

/** The cover to show: a video's thumbnail, or the image itself. Never the video file. */
function coverOf(m: Media): string | undefined {
  return m.thumbnail_url ?? (m.media_type === "VIDEO" ? undefined : m.media_url);
}

function Stat({ k, v, m }: { k: string; v: string; m?: string }) {
  return (
    <div className="pstat">
      <span className="pstat-k">{k}</span>
      <span className="pstat-v">{v}</span>
      {m && <span className="pstat-m">{m}</span>}
    </div>
  );
}

export default async function Posts() {
  const data = await latestKpis();
  if (!data) {
    return (
      <>
        <PageHead title="Posts" />
        <NoData />
      </>
    );
  }
  const { snap, kpis: k } = data;
  const base = k.baseline;
  const inWindow = new Set(k.detail.baselineWindow);
  const flagged = new Set(k.detail.copyrightFlags.map((f) => f.id));
  // Posts from before a 60+ day break belong to an older normal: show them, but don't rank them against today's.
  const restart = k.detail.gap ? k.detail.gap.before : null;
  const posts: Ranked[] = sortedMedia(snap)
    .map((m) => {
      const old = restart !== null && m.timestamp.slice(0, 10) < restart;
      return { m, old, x: !old && base && m.insights?.views ? m.insights.views / base : null };
    })
    .sort((a, b) => Number(a.old) - Number(b.old) || (b.x ?? -1) - (a.x ?? -1));
  const now = posts.filter((p) => !p.old);
  const older = posts.filter((p) => p.old);
  const top = now.filter((p) => p.x !== null).slice(0, 5);

  function row({ m, x, old }: Ranked) {
    const i = m.insights ?? {};
    const sends = ratio(i.shares, i.reach);
    const saves = ratio(i.saved, i.reach);
    const likes = ratio(i.likes ?? m.like_count, i.views);
    const aw = i.ig_reels_avg_watch_time ? i.ig_reels_avg_watch_time / 1000 : null;
    const holdPct = aw !== null && m.length_s ? (aw / m.length_s) * 100 : null;
    const isFlagged = flagged.has(m.id);
    return (
      <details className="prow" key={m.id}>
        <summary>
          <MiniThumb src={coverOf(m)} video={m.media_type === "VIDEO"} />
          <span className="prow-main">
            <span className="row-title">{firstLine(m.caption, 90) || "No caption"}</span>
            <span className="row-meta">
              {m.timestamp.slice(0, 10)} · {formatOf(m)}
              {m.pillar ? ` · ${m.pillar}` : ""}
            </span>
            <span className="prow-badges">
              {x !== null && x >= 3 && <span className="badge badge-good">outlier</span>}
              {inWindow.has(m.id) && <span className="badge">in baseline</span>}
              {isFlagged && <span className="badge badge-low">no file</span>}
            </span>
          </span>
          <span className="prow-num">{fmt(i.views)}</span>
          <span className={`prow-x${x !== null && x >= 3 ? " prow-x-hot" : ""}`}>{old ? "older" : x !== null ? `${x.toFixed(1)}x` : "n/a"}</span>
          <span className="prow-num prow-wide">{pct(sends.pct)}</span>
          <span className="prow-num prow-wide">{pct(saves.pct)}</span>
          <span className="prow-num prow-wide">{i.reels_skip_rate != null ? `${i.reels_skip_rate}%` : "n/a"}</span>
          <IconChevron className="prow-chev" />
        </summary>
        <div className="prow-detail">
          <div className="pstats">
            <Stat k="Views" v={fmt(i.views)} m={x !== null && base ? `${x.toFixed(1)}x your ${fmt(base)}` : undefined} />
            <Stat k="Sends" v={pct(sends.pct)} m={sends.pct !== null ? `${fmt(sends.num)} of ${fmt(sends.den)} reached` : undefined} />
            <Stat k="Saves" v={pct(saves.pct)} m={saves.pct !== null ? `${fmt(saves.num)} of ${fmt(saves.den)} reached` : undefined} />
            <Stat k="Skip rate" v={i.reels_skip_rate != null ? `${i.reels_skip_rate}%` : "n/a"} />
            <Stat k="Avg watch" v={aw !== null ? `${aw.toFixed(1)} s` : "n/a"} />
            <Stat k="Hold" v={holdPct !== null ? `${holdPct.toFixed(1)}%` : aw !== null ? "add length" : "n/a"} m={holdPct !== null ? `${aw!.toFixed(1)} of ${m.length_s} s` : undefined} />
            <Stat k="Likes" v={pct(likes.pct)} m={likes.pct !== null ? `${fmt(likes.num)} of ${fmt(likes.den)} views` : undefined} />
            <Stat k="Comments" v={fmt(i.comments ?? m.comments_count)} />
          </div>
          {isFlagged && <p className="hint">No video file came back for this post. Check Account Status in the app.</p>}
          <div className="prow-actions">
            <PostNotes id={m.id} length_s={m.length_s} pillar={m.pillar} style_fit={m.style_fit} />
            {m.permalink && (
              <a className="btn btn-sm btn-line" href={m.permalink} target="_blank" rel="noreferrer">
                Open on Instagram
              </a>
            )}
          </div>
        </div>
      </details>
    );
  }

  const head = (
    <div className="prow-head" aria-hidden="true">
      <span />
      <span>Post</span>
      <span className="prow-num">Views</span>
      <span className="prow-x">vs normal</span>
      <span className="prow-num prow-wide">Sends</span>
      <span className="prow-num prow-wide">Saves</span>
      <span className="prow-num prow-wide">Skip</span>
      <span />
    </div>
  );

  return (
    <>
      <PageHead
        title={
          <>
            Your posts, <em>ranked</em>
          </>
        }
        lead={base ? `Every post against your normal of ${fmt(base)} views. 3x or more is an outlier: study it and make more like it.` : "Every post with its numbers. Your baseline needs 5 recent Reels."}
      />

      {top.length > 0 && (
        <section className="covers" aria-label="Your best recent posts">
          {top.map(({ m, x }, n) => (
            <a key={m.id} className="cover" href={m.permalink ?? "#"} target="_blank" rel="noreferrer">
              <Cover src={coverOf(m)} video={m.media_type === "VIDEO"} />
              <span className="cover-rank">{n + 1}</span>
              <span className={`cover-x${x! >= 3 ? " cover-x-hot" : ""}`}>{x!.toFixed(1)}x</span>
              <span className="cover-title">{firstLine(m.caption, 60) || "No caption"}</span>
              <span className="cover-meta">
                {fmt(m.insights?.views)} views · {m.timestamp.slice(0, 10)}
              </span>
            </a>
          ))}
        </section>
      )}

      <Panel
        title={
          <>
            Every <em>post</em>
          </>
        }
        note="Sends and saves are per account reached. Open a post for all its numbers and your notes (length, pillar, style fit feed VRSA)."
        flush
        className="posts-panel"
      >
        {head}
        <div className="prows">{now.map(row)}</div>
      </Panel>

      {older.length > 0 && (
        <Panel
          title={
            <>
              Before your {k.detail.gap?.days}-day <em>break</em>
            </>
          }
          note="An older normal, so these aren't ranked against today's."
          flush
          className="posts-panel section"
        >
          <details className="older">
            <summary className="older-toggle">
              Show {older.length} older posts <IconChevron />
            </summary>
            {head}
            <div className="prows">{older.map(row)}</div>
          </details>
        </Panel>
      )}
    </>
  );
}
