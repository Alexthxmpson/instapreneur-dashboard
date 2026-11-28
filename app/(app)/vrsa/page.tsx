import CopyButton from "@/components/dash/CopyButton";
import { DeleteResearch, ResearchForm } from "@/components/dash/ResearchForm";
import { Checks, PageHead, Panel, StatCell } from "@/components/dash/ui";
import { firstLine, fmt, sortedMedia } from "@/lib/kpis";
import { readResearch } from "@/lib/research";
import { latestKpis } from "@/lib/snapshots";
import "../numbers.css";
import {
  makeYourVersionPrompt,
  ownContext,
  scoreOwn,
  scoreResearch,
  type VrsaResult,
} from "@/lib/vrsa";

export const dynamic = "force-dynamic";

function badge(r: VrsaResult) {
  const cls =
    r.verdict === "best" || r.verdict === "make"
      ? "badge badge-good"
      : r.verdict === "park"
        ? "badge"
        : "badge badge-mid";
  return (
    <span className={cls}>
      {r.verdict === "best"
        ? "4 of 4"
        : r.verdict === "make"
          ? "3 of 4"
          : r.verdict === "park"
            ? "park"
            : "fill in"}
    </span>
  );
}

const SHOW = 12;

const four = (r: VrsaResult): [string, VrsaResult["v"]][] => [
  ["V", r.v],
  ["R", r.r],
  ["S", r.s],
  ["A", r.a],
];

export default async function Vrsa() {
  const [data, research] = await Promise.all([latestKpis(), readResearch()]);
  const media = data
    ? sortedMedia(data.snap).filter((m) => m.insights?.views)
    : [];
  const ctx = ownContext(media, data?.kpis.baseline ?? null);
  const own = media
    .map((m) => ({ m, r: scoreOwn(m, ctx) }))
    .sort((a, b) => b.r.score - a.r.score);
  const scored = research.map((p) => ({ p, r: scoreResearch(p) }));
  const ownMake = own.filter(({ r }) => r.score >= 3).length;
  const researchMake = scored.filter(({ r }) => r.score >= 3).length;

  return (
    <>
      <PageHead
        title={
          <>
            What to make <em>again</em>
          </>
        }
        lead="Virality, Recency, Style, Account size. Three of four: make it. Under three: park it. You never repost: you make your own version in your own words and footage."
      />

      <section className="panel strip" aria-label="VRSA summary">
        <StatCell
          label="Your posts scored"
          value={String(own.length)}
          maths="Every post with views in your latest pull."
        />
        <StatCell
          label="Make more"
          value={String(ownMake)}
          unit={own.length ? `of ${own.length}` : undefined}
          maths="Your posts with 3 or 4 of the 4 checks."
        />
        <StatCell
          label="Research logged"
          value={String(scored.length)}
          maths="Posts by others you added below."
        />
        <StatCell
          label="Worth your version"
          value={String(researchMake)}
          unit={scored.length ? `of ${scored.length}` : undefined}
          maths="Research posts with 3 or 4 of the 4 checks."
        />
      </section>

      <Panel
        className="vrsa-panel"
        title={
          <>
            Which of yours to make <em>more</em> of
          </>
        }
        note={
          <>
            V = likes per view (or sends and saves per view) at or above your
            own median
            {ctx.likeRateMedian !== null
              ? ` (${ctx.likeRateMedian.toFixed(1)}% likes per view)`
              : ""}
            . R = posted in the last 60 days. S = your style fit rating, or the
            same format as your top 3 posts. A = beat your baseline
            {ctx.baseline ? ` of ${fmt(ctx.baseline)} views` : ""}.
          </>
        }
        flush
      >
        {own.length === 0 ? (
          <p className="panel-empty">No posts with views yet.</p>
        ) : (
          <>
            {/* Twelve rows show; the rest unfold with a CSS-only toggle, so the page stays short and needs no client code. */}
            {own.length > SHOW && (
              <input
                type="checkbox"
                id="vrsa-all"
                className="sr-only vrsa-toggle"
              />
            )}
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>Post</th>
                    <th>Checks</th>
                    <th>Verdict</th>
                    <th>Why</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {own.map(({ m, r }, n) => (
                    <tr
                      key={m.id}
                      className={n >= SHOW ? "vrsa-more" : undefined}
                    >
                      <td style={{ minWidth: 180 }}>
                        <span className="vrsa-post">
                          {firstLine(m.caption, 60) || "No caption"}
                        </span>
                        <div className="post-meta">
                          {m.timestamp.slice(0, 10)} · {fmt(m.insights.views)}{" "}
                          views
                        </div>
                      </td>
                      <td>
                        <Checks checks={four(r)} />
                      </td>
                      <td>{badge(r)}</td>
                      <td style={{ minWidth: 220 }}>
                        <details className="why">
                          <summary>Show the maths</summary>
                          <span className="maths">
                            {[r.v, r.r, r.s, r.a]
                              .map((c) => `${c.label}: ${c.maths}`)
                              .join(". ")}
                          </span>
                        </details>
                      </td>
                      <td>
                        {r.score >= 3 && (
                          <CopyButton
                            text={makeYourVersionPrompt({
                              caption: firstLine(m.caption, 120),
                            })}
                            label="Make another"
                          />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {own.length > SHOW && (
              <label htmlFor="vrsa-all" className="vrsa-all">
                <span className="vrsa-all-more">
                  Show all {own.length} posts
                </span>
                <span className="vrsa-all-less">Show the top {SHOW}</span>
              </label>
            )}
          </>
        )}
      </Panel>

      <Panel
        className="vrsa-panel"
        title={
          <>
            Posts by others worth <em>your</em> version
          </>
        }
        note={
          <>
            V = likes / views x 100, about 10% or more is strong. R = went up in
            the last 7 days (14 at most, with 15%+ likes per view). S = your
            style fit rating, 4 or 5. A = the account has under 50,000
            followers. These are rules of thumb, not Instagram facts.
          </>
        }
        flush
      >
        <div className="panel-body">
          <ResearchForm />
        </div>
        {scored.length > 0 && (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Topic</th>
                  <th>Checks</th>
                  <th>Verdict</th>
                  <th>Why</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {scored.map(({ p, r }) => (
                  <tr key={p.id}>
                    <td style={{ minWidth: 180 }}>
                      {p.url ? (
                        <a href={p.url} target="_blank" rel="noreferrer">
                          {p.topic || p.url}
                        </a>
                      ) : (
                        p.topic || "untitled"
                      )}
                      <div className="post-meta">
                        {p.account ? `@${p.account}` : ""}{" "}
                        {p.e_type ? `· ${p.e_type}` : ""}
                      </div>
                    </td>
                    <td>
                      <Checks checks={four(r)} />
                    </td>
                    <td>{badge(r)}</td>
                    <td style={{ minWidth: 220 }}>
                      <details className="why">
                        <summary>Show the maths</summary>
                        <span className="maths">
                          {r.verdictText}{" "}
                          {[r.v, r.r, r.s, r.a]
                            .map((c) => `${c.label}: ${c.maths}`)
                            .join(". ")}
                        </span>
                      </details>
                    </td>
                    <td>
                      <div className="btn-row">
                        {r.score >= 3 && (
                          <CopyButton
                            text={makeYourVersionPrompt(p)}
                            label="Make your version"
                          />
                        )}
                        <DeleteResearch id={p.id} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
