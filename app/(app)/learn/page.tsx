import type { Metadata } from "next";
import Link from "next/link";
import { IconChevron } from "@/components/dash/icons";
import { PageHead, Panel } from "@/components/dash/ui";
import { curriculum } from "@/lib/ai/content";
import css from "./learn.module.css";

export const metadata: Metadata = { title: "Learn | Instapreneur" };

export default async function LearnPage() {
  const lessons = await curriculum();
  const total = lessons.reduce((n, l) => n + l.minutes, 0);
  const first = lessons[0];
  return (
    <>
      <PageHead
        title={
          <>
            The <em>curriculum</em>
          </>
        }
        lead="Read the modules in order the first time, then come back to the one your numbers point to."
      />
      {lessons.length === 0 && <p className="hint">The lessons are not in this copy yet (content/curriculum).</p>}
      <div className={css.indexGrid}>
        <Panel title="Modules" note={`${lessons.length} short modules, in order.`} flush>
          <ol className={`${css.modules} rows`}>
            {lessons.map((l) => (
              <li key={l.slug}>
                <Link href={`/learn/${l.slug}`} className={css.module}>
                  <span className={css.moduleNum}>{String(l.order).padStart(2, "0")}</span>
                  <span style={{ minWidth: 0 }}>
                    <span className={css.moduleTitle}>{l.title}</span>
                    {l.summary && <span className={css.moduleSummary}>{l.summary}</span>}
                  </span>
                  <span className={css.moduleMin}>{l.minutes ? `${l.minutes} min` : ""}</span>
                  <IconChevron className={css.chev} />
                </Link>
              </li>
            ))}
          </ol>
        </Panel>

        <aside className={css.indexSide}>
          <Panel flush>
            <div className={css.facts}>
              <div className={css.fact}>
                <strong>{lessons.length}</strong>
                <span>modules</span>
              </div>
              <div className={css.fact}>
                <strong>{total || "n/a"}</strong>
                <span>min of reading</span>
              </div>
            </div>
          </Panel>
          {first && (
            <Panel title="Start here" note={first.summary || undefined}>
              <Link className="btn btn-sm btn-block" href={`/learn/${first.slug}`}>
                Open module {String(first.order).padStart(2, "0")}
              </Link>
            </Panel>
          )}
          <Panel title="Reference" flush>
            <ul className={`${css.modules} rows`}>
              <li>
                <Link href="/learn/principles" className={css.module} style={{ gridTemplateColumns: "minmax(0, 1fr) 16px" }}>
                  <span style={{ minWidth: 0 }}>
                    <span className={css.moduleTitle}>The principles</span>
                    <span className={css.moduleSummary}>Every rule the dashboard, the coach and the audit use.</span>
                  </span>
                  <IconChevron className={css.chev} />
                </Link>
              </li>
              <li>
                <Link href="/skills" className={css.module} style={{ gridTemplateColumns: "minmax(0, 1fr) 16px" }}>
                  <span style={{ minWidth: 0 }}>
                    <span className={css.moduleTitle}>The Claude pack</span>
                    <span className={css.moduleSummary}>Skills that read the same files as this dashboard.</span>
                  </span>
                  <IconChevron className={css.chev} />
                </Link>
              </li>
            </ul>
          </Panel>
        </aside>
      </div>
    </>
  );
}
