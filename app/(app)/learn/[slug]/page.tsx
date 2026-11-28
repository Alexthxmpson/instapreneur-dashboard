import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { curriculum, principleIds, principles } from "@/lib/ai/content";
import { renderMarkdown } from "@/lib/ai/markdown";
import css from "../learn.module.css";
import Sidebar from "../Sidebar";

export async function generateStaticParams() {
  return (await curriculum()).map((l) => ({ slug: l.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const l = (await curriculum()).find((x) => x.slug === slug);
  return { title: l ? `${l.title} | Instapreneur` : "Learn | Instapreneur", description: l?.summary };
}

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const lessons = await curriculum();
  const i = lessons.findIndex((l) => l.slug === slug);
  if (i === -1) notFound();
  const l = lessons[i];
  const html = renderMarkdown(l.body, { ids: principleIds(await principles()) });
  const hasH1 = /^\s*#\s/.test(l.body);
  const prev = lessons[i - 1];
  const next = lessons[i + 1];
  return (
    <div className={css.layout}>
      <Sidebar lessons={lessons} current={slug} />
      <article className={css.article}>
        <p className={css.meta}>
          <strong>Module {String(l.order).padStart(2, "0")}</strong>
          {l.minutes ? <span>{l.minutes} min read</span> : null}
          <span>
            {i + 1} of {lessons.length}
          </span>
        </p>
        <div className={css.prose}>
          {!hasH1 && <h1>{l.title}</h1>}
          <div dangerouslySetInnerHTML={{ __html: html }} />
        </div>
        <nav className={css.pager} aria-label="Lessons">
          {prev ? (
            <Link href={`/learn/${prev.slug}`}>
              <span className={css.pagerKicker}>Back</span>
              {prev.title}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`/learn/${next.slug}`}>
              <span className={css.pagerKicker}>Next</span>
              {next.title}
            </Link>
          ) : (
            <Link href="/learn/principles">
              <span className={css.pagerKicker}>Reference</span>
              The principles
            </Link>
          )}
        </nav>
      </article>
    </div>
  );
}
