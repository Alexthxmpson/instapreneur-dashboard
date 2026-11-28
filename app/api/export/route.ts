// "Export for Claude": the summary, the member's strategy files and the latest snapshot,
// as one markdown file or a zip, to drop into their own Claude with the instagram-audit skill.
import type { NextRequest } from "next/server";
import { denied, fail } from "@/lib/guard";
import { summaryMarkdown, weakestLink } from "@/lib/kpis";
import { readPulse } from "@/lib/pulse";
import { readResearch } from "@/lib/research";
import { topFixes } from "@/lib/rules";
import { latestKpis } from "@/lib/snapshots";
import { readText } from "@/lib/store";
import { zip } from "@/lib/zip";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STRATEGY = ["strategy/strategy.md", "strategy/voice.md", "strategy/dos-and-donts.md"];

export async function GET(req: NextRequest) {
  const no = denied(req);
  if (no) return no;
  const data = await latestKpis();
  if (!data) return fail(404, "No numbers yet. Pull once first.");
  const { snap, kpis, date } = data;
  const fixes = topFixes(kpis, 3, data.tags);
  const weak = weakestLink(kpis);
  let summary = summaryMarkdown(snap, kpis);
  summary += `\n## Top fixes from the dashboard rules\n${fixes.map((f, i) => `${i + 1}. ${f.fix} (${f.finding})`).join("\n") || "None right now."}\n`;
  summary += `\nWeakest link: ${weak.title}. ${weak.why}\n`;
  const strategy = (await Promise.all(STRATEGY.map(async (k) => ({ key: k, text: await readText(k) })))).filter((s) => s.text);
  const onboarding = await readText("onboarding.json");
  const pulse = await readPulse();
  const research = await readResearch();
  const handle = snap.profile.username || "account";
  const format = req.nextUrl.searchParams.get("format") === "zip" ? "zip" : "md";

  if (format === "zip") {
    const files = [
      { name: "README.md", text: `Instagram export for @${handle}, ${date}.\nOpen your Claude with the instagram-audit skill and say: "use the files in this folder".\n` },
      { name: `data/summary-${date}.md`, text: summary },
      { name: `data/pull-${date}.json`, text: JSON.stringify(snap, null, 1) },
      ...strategy.map((s) => ({ name: s.key.replace("strategy/", ""), text: s.text as string })),
      ...(onboarding ? [{ name: "data/onboarding.json", text: onboarding }] : []),
      ...(pulse.length ? [{ name: "data/pulse-log.json", text: JSON.stringify(pulse, null, 1) }] : []),
      ...(research.length ? [{ name: "data/vrsa-research.json", text: JSON.stringify(research, null, 1) }] : []),
    ].map((f) => ({ ...f, name: `instagram/${f.name}` }));
    const body = zip(files);
    return new Response(body as unknown as BodyInit, {
      headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="instagram-${handle}-${date}.zip"`, "Cache-Control": "no-store" },
    });
  }

  const md = [
    `# Instagram export for @${handle}, ${date}`,
    "",
    "Paste this into your Claude with the instagram-audit skill, or attach the file.",
    "",
    summary,
    ...strategy.flatMap((s) => [`\n---\n\n# File: ${s.key.replace("strategy/", "")}\n`, s.text as string]),
    pulse.length ? `\n---\n\n# Weekly log\n\n${pulse.slice(0, 8).map((e) => `- ${e.date}: change "${e.change}", test "${e.test}"`).join("\n")}\n` : "",
    "\n---\n\n# Latest snapshot (raw)\n",
    "```json",
    JSON.stringify(snap, null, 1),
    "```",
    "",
  ].join("\n");
  return new Response(md, {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Content-Disposition": `attachment; filename="instagram-${handle}-${date}.md"`, "Cache-Control": "no-store" },
  });
}
