// Markdown to HTML for the curriculum and principles. Raw HTML in the source is
// escaped, links and images only keep safe URLs, and principle ids in backticks
// become links to /learn/principles#id. Server only.
import "server-only";
import { Marked, type Tokens } from "marked";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

function safeUrl(href: string, images = false): string | null {
  const h = href.trim();
  if (/^(https?:)?\/\//i.test(h)) return h;
  if (!images && /^mailto:/i.test(h)) return h;
  if (/^[#/.]/.test(h) || /^[\w-]+(\.[\w]+)?([#?].*)?$/.test(h)) return h; // relative
  return null;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/&[a-z#0-9]+;/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * ids: known principle ids. onPrinciplesPage: the bold id that starts each entry becomes its anchor,
 * and links stay on the page.
 */
export function renderMarkdown(md: string, opts: { ids: Set<string>; onPrinciplesPage?: boolean }): string {
  const { ids, onPrinciplesPage = false } = opts;
  const href = (id: string) => (onPrinciplesPage ? `#${id}` : `/learn/principles#${id}`);
  const m = new Marked({ gfm: true });
  m.use({
    renderer: {
      html(token: Tokens.HTML | Tokens.Tag) {
        return esc(token.text);
      },
      link(this: { parser: { parseInline: (t: Tokens.Generic[]) => string } }, token: Tokens.Link) {
        const text = this.parser.parseInline(token.tokens);
        const url = safeUrl(token.href);
        if (!url) return text;
        const ext = /^(https?:)?\/\//i.test(url);
        return `<a href="${esc(url)}"${token.title ? ` title="${esc(token.title)}"` : ""}${ext ? ' target="_blank" rel="noopener noreferrer"' : ""}>${text}</a>`;
      },
      image(token: Tokens.Image) {
        const url = safeUrl(token.href, true);
        return url ? `<img src="${esc(url)}" alt="${esc(token.text)}" loading="lazy">` : esc(token.text);
      },
      codespan(token: Tokens.Codespan) {
        if (ids.has(token.text)) return `<a class="principle" href="${href(token.text)}"><code>${token.text}</code></a>`;
        return false;
      },
      strong(this: { parser: { parseInline: (t: Tokens.Generic[]) => string } }, token: Tokens.Strong) {
        const only = token.tokens.length === 1 ? token.tokens[0] : null;
        if (onPrinciplesPage && only?.type === "codespan" && ids.has((only as Tokens.Codespan).text)) {
          const id = (only as Tokens.Codespan).text;
          return `<strong id="${id}" class="principle-id"><a href="#${id}"><code>${id}</code></a></strong>`;
        }
        return `<strong>${this.parser.parseInline(token.tokens)}</strong>`;
      },
      heading(this: { parser: { parseInline: (t: Tokens.Generic[]) => string } }, token: Tokens.Heading) {
        const inner = this.parser.parseInline(token.tokens);
        return `<h${token.depth} id="${slugify(inner)}">${inner}</h${token.depth}>\n`;
      },
    },
  });
  return m.parse(md, { async: false }) as string;
}
