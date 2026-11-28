import Link from "next/link";
import { Banner, Delta, NoData, PageHead, Panel, pctText, Sparkline, StatCell, type Tone } from "@/components/dash/ui";
import { fmt, signed, weakestLink } from "@/lib/kpis";
import { rulesAreStub, topFixes } from "@/lib/rules";
import { latestKpis, trend } from "@/lib/snapshots";
import { IconChevron } from "@/components/dash/icons";

export const dynamic = "force-dynamic";

// Tints follow the same lines as content/rules.json (momentum-low/high, quiet-followers, profile-not-converting).
function momentumTone(beat: number | null): Tone {
  return beat === null ? "neutral" : beat <= 1 ? "low" : beat >= 3 ? "good" : "mid";
}
function reachTone(p: number | null): Tone {
  return p === null ? "neutral" : p < 5 ? "low" : p < 10 ? "mid" : "good";
}
function conversionTone(p: number | null): Tone {
  return p === null ? "neutral" : p < 3 ? "low" : p < 8 ? "mid" : "good";
}

export default async function Overview() {
  const [data, points] = await Promise.all([latestKpis(), trend(12)]);
  if (!data) {
    return (
      <>
        <PageHead title="Overview" lead="Your numbers against your own normal, and what to fix first." />
        <NoData />
      </>
    );
  }
  const { kpis: k, prev: p, snap } = data;
  const d = k.detail;
  const weak = weakestLink(k);
  const fixes = topFixes(k, 3, data.tags);

  const lever = weak.id === "not-enough" ? "Post a few more Reels and the dashboard will find your weakest link." : `The biggest lever right now: ${weak.title.toLowerCase()}.`;
  const sub = k.baseline !== null ? `Your normal is ${fmt(k.baseline)} views a Reel. ${lever}` : lever;
  const byId = new Map(snap.media.map((m) => [m.id, m]));

  return (
    <div className="ov">
      <header className="ov-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="ov-title">
            {d.momentum ? (
              <>
                {d.momentum.beat} of your last {d.momentum.of} Reels beat your <em>normal</em>.
              </>
            ) : (
              <>
                Your <em>normal</em> needs a few more Reels.
              </>
            )}
          </h1>
          <p className="ov-sub">{sub}</p>
        </div>
        <div className="ov-actions">
          <Link className="btn btn-sm btn-line" href="/weekly">
            Weekly review
          </Link>
          <Link className="btn btn-sm" href="/tools/hooks">
            Write hooks
          </Link>
        </div>
      </header>

      {d.copyrightFlags.length > 0 && (
        <Banner title="Check Account Status">
          <p>
            {d.copyrightFlags.length} of your last 15 videos {d.copyrightFlags.length === 1 ? "has" : "have"} no file in the API. Instagram does this when a post contains
            flagged copyrighted material. Open Account Status in the app and look at those posts.{" "}
            <Link href="/posts">See which posts</Link>
          </p>
        </Banner>
      )}

      <section className="panel strip" aria-label="Key numbers">
        <StatCell
          label="Momentum"
          value={d.momentum ? `${d.momentum.beat}` : "n/a"}
          unit={d.momentum ? `of ${d.momentum.of}` : undefined}
          share={d.momentum ? d.momentum.beat / d.momentum.of : null}
          tone={momentumTone(k.momentum_beat)}
          maths={d.momentum ? `Reels over your baseline of ${fmt(k.baseline)}. 3 of 5 or more means growing.` : undefined}
        >
          <Delta now={k.momentum_beat} before={p?.momentum_beat} />
        </StatCell>
        <StatCell
          label="Follower reach"
          value={pctText(k.follower_reach_pct)}
          share={k.follower_reach_pct === null ? null : k.follower_reach_pct / 100}
          tone={reachTone(k.follower_reach_pct)}
          maths={`followers reached / followers: ${d.followerReach.maths}`}
        >
          <Delta now={k.follower_reach_pct} before={p?.follower_reach_pct} unit=" pts" digits={1} />
        </StatCell>
        <StatCell
          label="Profile conversion"
          value={pctText(k.profile_conversion_pct)}
          share={k.profile_conversion_pct === null ? null : k.profile_conversion_pct / 100}
          tone={conversionTone(k.profile_conversion_pct)}
          maths={`follows / profile visits: ${d.profileConversion.maths}`}
        >
          <Delta now={k.profile_conversion_pct} before={p?.profile_conversion_pct} unit=" pts" digits={1} />
        </StatCell>
        <StatCell label="Your normal" value={k.baseline === null ? "n/a" : fmt(k.baseline)} unit={k.baseline === null ? undefined : "views"} maths={d.baselineNote}>
          <Delta now={k.baseline} before={p?.baseline} />
          <Sparkline values={points.map((x) => x.baseline)} label="Baseline, one point a week" />
        </StatCell>
      </section>
      {k.follower_reach_pct !== null && k.follower_reach_pct < 10 && (k.followers ?? 0) > 10000 && (
        <p className="hint strip-hint">Low follower reach on a big account means many old followers no longer watch. Follower count isn&apos;t health.</p>
      )}

      <div className="ov-grid">
        <Panel
          title={
            <>
              What to <em>work on</em>
            </>
          }
          note="This week. Your account compared with itself, never with anyone else."
          flush
        >
          {fixes.length === 0 ? (
            <p className="panel-empty">Nothing crosses a line right now. Keep your rhythm and run one test this week.</p>
          ) : (
            <ol className="rows fix-rows">
              {fixes.map((f, i) => (
                <li className="row fix-row" key={f.rule.id}>
                  <span className="fix-num">{String(i + 1).padStart(2, "0")}</span>
                  <div style={{ minWidth: 0 }}>
                    <p className="fix-text">
                      {f.fix}
                      {f.rule.priority === 1 && <span className="badge badge-low">account risk</span>}
                    </p>
                    <p className="fix-why">{f.finding}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
          {rulesAreStub && <p className="panel-foot hint">Starter rules only. The full rule set ships with the next update.</p>}
        </Panel>

        <div className="ov-side">
          <section className="weak" aria-label="Your weakest link">
            <span className="label-mono">Your weakest link</span>
            <h2>{weak.title}</h2>
            <p className="weak-why">{weak.why}</p>
            <details className="weak-proof">
              <summary>How we know</summary>
              <p>{weak.maths}</p>
              <p className="hint">A working rule that compares your account with itself, not an Instagram fact.</p>
            </details>
          </section>

          <Panel
            title={
              <>
                Make <em>more</em> of these
              </>
            }
            note="3x your normal or more."
            action={
              <Link className="panel-link" href="/posts">
                All posts <IconChevron />
              </Link>
            }
            flush
          >
            {d.outliers.length === 0 ? (
              <p className="panel-empty">No outliers in your recent posts yet. One will show here the day a post does 3x your normal.</p>
            ) : (
              <ul className="rows">
                {d.outliers.map((o) => {
                  const m = byId.get(o.id);
                  const img = m?.thumbnail_url ?? (m?.media_type === "VIDEO" ? undefined : m?.media_url);
                  return (
                    <li key={o.id}>
                      <a className="row outlier-row" href={m?.permalink ?? "/posts"} target={m?.permalink ? "_blank" : undefined} rel="noreferrer">
                        <span className="mini-thumb">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {img && <img src={img} alt="" loading="lazy" referrerPolicy="no-referrer" />}
                        </span>
                        <span style={{ minWidth: 0, flex: 1 }}>
                          <span className="row-title">{o.caption}</span>
                          <span className="row-meta">
                            {o.date} · {o.maths}
                          </span>
                        </span>
                        <span className="outlier-x">{o.x.toFixed(1)}x</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      <Panel
        title={
          <>
            All your <em>numbers</em>
          </>
        }
        note={data.prevDate ? `Changes compare with your own snapshot from ${data.prevDate}.` : "Week-on-week changes show after your second weekly snapshot."}
        flush
      >
        <div className="cells">
          <StatCell label="Followers" value={k.followers === null ? "n/a" : fmt(k.followers)} maths={`Accounts engaged (30 days): ${fmt(k.accounts_engaged)}`} />
          <StatCell label="Curiosity" value={pctText(k.curiosity_pct)} maths={`profile visits / accounts reached: ${d.curiosity.maths}`}>
            <Delta now={k.curiosity_pct} before={p?.curiosity_pct} unit=" pts" digits={1} />
          </StatCell>
          <StatCell
            label="Net follows, 30 days"
            value={d.netFollows ? signed(d.netFollows.net) : "n/a"}
            maths={d.netFollows ? `${fmt(d.netFollows.follows)} follows - ${fmt(d.netFollows.unfollows)} unfollows` : "not available"}
          >
            <Delta now={k.net_follows} before={p?.net_follows} />
          </StatCell>
          <StatCell label="Reach beyond followers" value={pctText(k.reach_beyond_pct)} maths={`non-followers reached / accounts reached: ${d.reachBeyond.maths}`}>
            <Delta now={k.reach_beyond_pct} before={p?.reach_beyond_pct} unit=" pts" digits={1} />
          </StatCell>
          <StatCell label="Next-step rate" value={pctText(k.next_step_pct)} maths={`link taps / profile visits: ${d.nextStep.maths}. Count keyword DMs yourself; the API can't see them.`} />
          <StatCell label="Posts, 30 days" value={String(k.posts_last_30)} maths={`${k.posts_per_week.toFixed(1)} a week`} />
          <StatCell label="Days since last post" value={k.days_since_last_post === null ? "n/a" : String(k.days_since_last_post)} maths={`Longest gap in your last 15 posts: ${k.longest_gap_days ?? "n/a"} days`} />
          <StatCell label="Stories live now" value={String(k.stories_live)} maths="Stories posted in the last 24 hours." />
        </div>
      </Panel>
    </div>
  );
}
