import Link from "next/link";
import type { Lesson } from "@/lib/ai/content";
import css from "./learn.module.css";

function List({ lessons, current }: { lessons: Lesson[]; current?: string }) {
  return (
    <ol>
      {lessons.map((l) => (
        <li key={l.slug}>
          <Link href={`/learn/${l.slug}`} aria-current={current === l.slug ? "page" : undefined}>
            <span className={css.num}>{String(l.order).padStart(2, "0")}</span>
            {l.title}
          </Link>
        </li>
      ))}
      <li>
        <Link href="/learn/principles" aria-current={current === "principles" ? "page" : undefined}>
          <span className={css.num}>··</span>
          The principles
        </Link>
      </li>
    </ol>
  );
}

/** The module index: a slim sticky column on wide screens, a folded "All modules" on smaller ones. */
export default function Sidebar({ lessons, current }: { lessons: Lesson[]; current?: string }) {
  const at = lessons.findIndex((l) => l.slug === current);
  return (
    <>
      <details className={css.tocMobile}>
        <summary>
          All modules
          <span>{at >= 0 ? `${at + 1} of ${lessons.length}` : `${lessons.length} modules`}</span>
        </summary>
        <nav aria-label="Curriculum">
          <List lessons={lessons} current={current} />
        </nav>
      </details>
      <nav className={css.side} aria-label="Curriculum">
        <p className={css.sideTitle}>Modules</p>
        <List lessons={lessons} current={current} />
      </nav>
    </>
  );
}
