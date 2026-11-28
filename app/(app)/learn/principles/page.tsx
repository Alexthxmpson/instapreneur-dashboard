import type { Metadata } from "next";
import { curriculum, frontMatter, principleIds, principles } from "@/lib/ai/content";
import { renderMarkdown } from "@/lib/ai/markdown";
import css from "../learn.module.css";
import Sidebar from "../Sidebar";

export const metadata: Metadata = { title: "The principles | Instapreneur" };

export default async function PrinciplesPage() {
  const [lessons, raw] = await Promise.all([curriculum(), principles()]);
  const { body } = frontMatter(raw);
  const html = renderMarkdown(body, { ids: principleIds(raw), onPrinciplesPage: true });
  return (
    <div className={css.layout}>
      <Sidebar lessons={lessons} current="principles" />
      <article className={css.article}>
        <p className={css.meta}>
          <strong>Reference</strong>
          <span>The principles</span>
        </p>
        <div className={css.prose}>
          {body.trim() ? <div dangerouslySetInnerHTML={{ __html: html }} /> : <p>The principles file is not in this copy yet.</p>}
        </div>
      </article>
    </div>
  );
}
