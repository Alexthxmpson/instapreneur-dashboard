import { Delta, NoData, PageHead, Panel, pctText, Sparkline, StatCell } from "@/components/dash/ui";
import { fmt, ratio, signed } from "@/lib/kpis";
import { latestKpis, trend } from "@/lib/snapshots";
import "../numbers.css";

export const dynamic = "force-dynamic";

function Countries({ rows, total }: { rows: { code: string; value: number }[]; total: number | null }) {
  if (!rows.length) return <p className="muted">Instagram shows countries once you have 100 or more followers.</p>;
  const sum = total || rows.reduce((a, r) => a + r.value, 0);
  return (
    <div className="bars">
      {rows.slice(0, 8).map((r) => {
        const p = (r.value / sum) * 100;
        return (
          <div className="bar-row" key={r.code}>
            <span className="mono">{r.code}</span>
            <span className="bar bar-neutral" aria-hidden="true">
              <span style={{ width: `${Math.min(100, p)}%` }} />
            </span>
            <span title={`${fmt(r.value)} / ${fmt(sum)}`}>{p.toFixed(1)}%</span>
          </div>
        );
      })}
    </div>
  );
}

export default async function Audience() {
  const [data, points] = await Promise.all([latestKpis(), trend(12)]);
  if (!data) {
    return (
      <>
        <PageHead title="Audience" />
        <NoData />
      </>
    );
  }
  const { kpis: k, prev: p } = data;
  const d = k.detail;
  const viewsBeyond = ratio(d.viewsSplit.nonFollower, d.viewsSplit.total);
  return (
    <>
      <PageHead
        title={
          <>
            Who <em>sees</em> you
          </>
        }
        lead="Who sees you, and whether your followers still watch. Last 30 days."
      />
      <section className="panel strip cells-3" aria-label="Audience numbers">
        <StatCell label="Follower reach" value={pctText(k.follower_reach_pct)} maths={`followers reached / followers: ${d.followerReach.maths}`}>
          <Delta now={k.follower_reach_pct} before={p?.follower_reach_pct} unit=" pts" digits={1} />
          <Sparkline values={points.map((x) => x.followerReach)} label="Follower reach, one point a week" />
        </StatCell>
        <StatCell label="Reach beyond followers" value={pctText(k.reach_beyond_pct)} maths={`non-followers reached / accounts reached: ${d.reachBeyond.maths}`}>
          <Delta now={k.reach_beyond_pct} before={p?.reach_beyond_pct} unit=" pts" digits={1} />
        </StatCell>
        <StatCell label="Views from non-followers" value={pctText(viewsBeyond.pct)} maths={`non-follower views / views: ${viewsBeyond.maths}`} />
        <StatCell
          label="Net follows, 30 days"
          value={d.netFollows ? signed(d.netFollows.net) : "n/a"}
          maths={d.netFollows ? `${fmt(d.netFollows.follows)} follows - ${fmt(d.netFollows.unfollows)} unfollows = ${signed(d.netFollows.net)}` : "not available"}
        >
          <Delta now={k.net_follows} before={p?.net_follows} />
          <Sparkline values={points.map((x) => x.netFollows)} label="Net follows, one point a week" />
        </StatCell>
        <StatCell label="Followers" value={fmt(k.followers)} maths={`following ${fmt(k.following)}`}>
          <Delta now={k.followers} before={p?.followers} />
          <Sparkline values={points.map((x) => x.followers)} label="Followers, one point a week" />
        </StatCell>
        <StatCell label="Accounts engaged, 30 days" value={fmt(k.accounts_engaged)} maths={`accounts engaged / accounts reached: ${ratio(k.accounts_engaged, d.curiosity.den).maths}`} />
      </section>
      <p className="hint num-hint">
        Low follower reach on a big account means old followers no longer watch. Reach beyond followers is how far your posts travel past people who
        already follow you. Don&apos;t treat follower count as health.
      </p>
      <div className="num-grid">
        <Panel
          title={
            <>
              Where they <em>live</em>
            </>
          }
          note="Share of followers by country. If most live far from the people you want to reach, posts get shown to the wrong crowd."
        >
          <Countries rows={d.countries} total={k.followers} />
        </Panel>
        <Panel
          title={
            <>
              Who <em>engages</em>
            </>
          }
          note="Share of engaged accounts by country, this month."
        >
          <Countries rows={d.engagedCountries} total={null} />
        </Panel>
      </div>
    </>
  );
}
