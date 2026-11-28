import type { Metadata } from "next";
import Link from "next/link";
import { CopyButton } from "@/components/ai/Copy";
import s from "@/components/ai/ui.module.css";
import { PageHead, Panel } from "@/components/dash/ui";
import { skills } from "@/lib/ai/content";
import css from "../learn/learn.module.css";

export const metadata: Metadata = { title: "Skills | Instapreneur" };

const BASE = "https://classroom.ainable.net/skills";

function links(file: string, name: string) {
  const url = /^https?:\/\//.test(file) ? file : null;
  return {
    zip: url && url.endsWith(".zip") ? url : `${BASE}/${name}.zip`,
    raw: url && !url.endsWith(".zip") ? url : `${BASE}/${name}/SKILL.md`,
  };
}

export default async function SkillsPage() {
  // Ready skills first, planned ones after, file order otherwise.
  const list = (await skills()).sort((a, b) => Number(a.status === "planned") - Number(b.status === "planned"));
  return (
    <>
      <PageHead
        title={
          <>
            The Claude <em>pack</em>
          </>
        }
        lead="Skills are written instructions your Claude follows to do one job, one question at a time. They read the same files as this dashboard (strategy.md, voice.md, dos-and-donts.md), so your Claude and your dashboard always agree."
      />

      {list.length === 0 && <p className="hint">The skill list is not in this copy yet (content/skills.json).</p>}

      {list.length > 0 && (
        <Panel title="Skills" note={`${list.filter((k) => (k.status ?? "ready") === "ready").length} ready to use.`} flush>
          <ul className={`${css.skills} rows`}>
            {list.map((k) => {
              const l = links(k.file, k.name);
              const ready = (k.status ?? "ready") === "ready";
              return (
                <li key={k.name}>
                  <div className={css.skill} style={ready ? undefined : { opacity: 0.7 }}>
                    <div style={{ minWidth: 0 }}>
                      <h3 className={css.skillTitle}>{k.title}</h3>
                      <p className={css.skillWhat}>{k.what}</p>
                      {k.when && <p className={css.skillWhen}>Use it when: {k.when}</p>}
                    </div>
                    <div className={css.skillSide}>
                      {ready ? <code className={s.mono}>{k.command || `/${k.name}`}</code> : <span className="badge">Coming soon</span>}
                      {ready && (
                        <div className={css.skillActions}>
                          <a className={s.btnQuiet} href={l.zip}>
                            Download zip
                          </a>
                          <a className={s.btnQuiet} href={l.raw} target="_blank" rel="noopener noreferrer">
                            Read the file
                          </a>
                          <CopyButton text={k.command || `/${k.name}`} label="Copy command" />
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
      )}

      <div className={css.howGrid}>
        <Panel title="Install in Claude Code" note="Warp or any terminal.">
          <ol>
            <li>
              Install Claude Code if you don&apos;t have it. On a Mac or Linux, paste this into your terminal:
              <div className={s.row} style={{ marginTop: 6 }}>
                <code className={s.mono}>curl -fsSL https://claude.ai/install.sh | bash</code>
                <CopyButton text="curl -fsSL https://claude.ai/install.sh | bash" />
              </div>
              <span className={s.hint}>On Windows, in PowerShell: </span>
              <code className={s.mono}>irm https://claude.ai/install.ps1 | iex</code>
            </li>
            <li>Download a skill zip above and unzip it. You get a folder with the skill&apos;s name.</li>
            <li>
              Move that folder into <code className={s.mono}>~/.claude/skills/</code>, so the file sits at{" "}
              <code className={s.mono}>~/.claude/skills/&lt;name&gt;/SKILL.md</code>. On a Mac, press Cmd + Shift + . in
              Finder to see hidden folders.
            </li>
            <li>
              Make a folder for your Instagram work, open your terminal there, run <code className={s.mono}>claude</code>{" "}
              and type the skill&apos;s command, for example <code className={s.mono}>/instagram-audit</code>.
            </li>
            <li>
              So it uses your dashboard work: put your three files from <Link href="/strategy">Strategy</Link> in an{" "}
              <code className={s.mono}>instagram/</code> folder there. The export in <Link href="/settings">Settings</Link>{" "}
              gives you them with your latest numbers in one zip.
            </li>
          </ol>
        </Panel>

        <Panel title="Or use a claude.ai Project" note="Nothing to install.">
          <ol>
            <li>On claude.ai, open Projects and create a new project, one per skill.</li>
            <li>
              Upload the skill&apos;s <code className={s.mono}>SKILL.md</code> and the files in its references folder
              (from the zip) as project knowledge. Add your strategy.md, voice.md and dos-and-donts.md too.
            </li>
            <li>
              Paste this into the project instructions: &quot;Follow SKILL.md exactly. Begin when I say start.&quot;
            </li>
            <li>Open a chat in the project and type &quot;start&quot;.</li>
          </ol>
          <p className={s.hint} style={{ marginTop: 14 }}>
            Free plans work too: open the raw file, copy all of it into a new chat, send it, then type &quot;start&quot;.
          </p>
        </Panel>
      </div>
    </>
  );
}
