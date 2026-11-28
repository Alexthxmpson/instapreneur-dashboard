import WeeklyForm from "@/components/dash/WeeklyForm";
import { formatOf, NoData, PageHead, Panel } from "@/components/dash/ui";
import { firstLine, fmt, ratio, sortedMedia, ts, weakestLink } from "@/lib/kpis";
import { readPulse } from "@/lib/pulse";
import { topFixes } from "@/lib/rules";
import { latestKpis } from "@/lib/snapshots";
import type { Media } from "@/lib/types";
import "../numbers.css";

export const dynamic = "force-dynamic";

const CHANGE: Record<string, string> = {
  "first-3-seconds": "Open every Reel on the point: show or say the payoff in the first second, no intro.",
  "worth-passing-on": "Before posting, name who you'd send it to or why someone would save it. Rework it until you can.",
  curiosity: "End each post with a reason to see more of you: a series, a part two, or a pinned guide on your profile.",
  "not-enough": "Post 3 Reels this week so the dashboard has a normal to compare with.",
};

function Column({ m, base, label }: { m: Media; base: number | null; label: string }) {
  const i = m.insights;
  const aw = i.ig_reels_avg_watch_time ? i.ig_reels_avg_watch_time / 1000 : null;
  return (
    <div className="compare-col">
      <span className={label === "Normal" ? "badge compare-tag" : "badge badge-good compare-tag"}>{label}</span>
      <p className="compare-title">{firstLine(m.caption, 80) || "No caption"}</p>
      <p className="compare-meta">
        {m.timestamp.slice(0, 10)} · {formatOf(m)}
        {m.pillar ? ` · ${m.pillar}` : ""}
      </p>
      <ul className="kv">
        <li>
          <span>Views vs normal</span>
          <span>{base && i.views ? `${fmt(i.views)} / ${fmt(base)} = ${(i.views / base).toFixed(1)}x` : fmt(i.views)}</span>
        </li>
        <li>
          <span>Sends</span>
          <span>{ratio(i.shares, i.reach).maths}</span>
        </li>
        <li>
          <span>Saves</span>
          <span>{ratio(i.saved, i.reach).maths}</span>
        </li>
        <li>
          <span>Skip rate</span>
          <span>{i.reels_skip_rate != null ? `${i.reels_skip_rate}%` : "n/a"}</span>
        </li>
        <li>
          <span>Avg watch</span>
          <span>{aw !== null ? `${aw.toFixed(1)} s` : "n/a"}</span>
        </li>
      </ul>
    </div>
  );
}

export default async function Weekly() {
  const [data, log] = await Promise.all([latestKpis(), readPulse()]);
  if (!data) {
    return (
      <>
        <PageHead title="Weekly review" />
        <NoData />
      </>
    );
  }
  const { snap, kpis: k } = data;
  const media = sortedMedia(snap).filter((m) => m.insights?.views);
  // The last 14 days, or the last 6 posts if fewer went up.
  const now = Date.now();
  let recent = media.filter((m) => now - ts(m) <= 14 * 86_400_000);
  if (recent.length < 3) recent = media.slice(0, 6);
  const top = [...recent].sort((a, b) => (b.insights.views ?? 0) - (a.insights.views ?? 0)).slice(0, 2);
  const normalId = k.detail.normal?.id;
  const normal = media.find((m) => m.id === normalId && !top.includes(m)) ?? null;
  const weak = weakestLink(k);
  const fix = topFixes(k, 1, data.tags)[0];
  const change = fix && fix.rule.priority === 1 ? fix.fix : CHANGE[weak.id];

  return (
    <>
      <PageHead
        title={
          <>
            Your weekly <em>review</em>
          </>
        }
        lead="20 minutes once a week: what worked, one change, one test."
      />
      <Panel
        title={
          <>
            1. Your top two against a <em>normal</em> one
          </>
        }
        note="Look for what the top two share that the normal one doesn't: the topic, the first 3 seconds, the format, the E."
        flush
      >
        <div className="compare">
          {top.map((m, i) => (
            <Column key={m.id} m={m} base={k.baseline} label={`Top ${i + 1}`} />
          ))}
          {normal && <Column m={normal} base={k.baseline} label="Normal" />}
        </div>
      </Panel>
      <div className="num-grid num-grid-wide">
        <Panel
          title={
            <>
              2. One change, one <em>test</em>
            </>
          }
          note={
            <>
              Weakest link right now: <strong>{weak.title}</strong>. <span className="mono">{weak.maths}</span>
            </>
          }
        >
          <WeeklyForm suggestedChange={change} top={top.map((m) => firstLine(m.caption, 80))} baseline={k.baseline} />
        </Panel>
        <Panel
          title={
            <>
              Your <em>log</em>
            </>
          }
          note={log.length ? `${log.length} ${log.length === 1 ? "review" : "reviews"} saved.` : undefined}
          flush
        >
          {log.length === 0 ? (
            <p className="panel-empty">Nothing saved yet. Your first review shows here.</p>
          ) : (
            <ul className="rows">
              {log.map((e) => (
                <li key={e.date}>
                  <div className="row log-row">
                    <span className="row-meta" style={{ marginTop: 0 }}>
                      {e.date} · baseline {fmt(e.baseline)}
                    </span>
                    {e.change && (
                      <p>
                        <strong>Change:</strong> {e.change}
                      </p>
                    )}
                    {e.test && (
                      <p>
                        <strong>Test:</strong> {e.test}
                      </p>
                    )}
                    {e.note && <p className="muted">{e.note}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
