"use client";

import Link from "next/link";
import { useState } from "react";
import { askAi, send } from "./call";
import { CopyButton, downloadText } from "./Copy";
import s from "./ui.module.css";

const FILES = ["strategy.md", "voice.md", "dos-and-donts.md"] as const;
type FileName = (typeof FILES)[number];
type Files = Record<FileName, string>;
const LABEL: Record<FileName, string> = { "strategy.md": "Strategy", "voice.md": "Voice", "dos-and-donts.md": "Do's and don'ts" };

export default function StrategyEditor({
  initial,
  hasAnswers,
  hasKey,
}: {
  initial: Files;
  hasAnswers: boolean;
  hasKey: boolean;
}) {
  const [files, setFiles] = useState<Files>(initial);
  const [saved, setSaved] = useState<Files>(initial);
  const [tab, setTab] = useState<FileName>("strategy.md");
  const [busy, setBusy] = useState<"" | "gen" | "save" | "import">("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [prompt, setPrompt] = useState("");
  const [pasted, setPasted] = useState("");

  const dirty = files[tab] !== saved[tab];
  const anyWritten = FILES.some((f) => saved[f].trim());

  async function generate() {
    if (anyWritten && hasKey && !confirm("This rewrites your three files from your answers and numbers. Your edits are kept where they still fit. Go on?")) return;
    setBusy("gen");
    setError("");
    setNote("");
    try {
      const a = await askAi<{ strategy: string; voice: string; dosAndDonts: string }>("/api/strategy/generate", {});
      if (a.kind === "prompt") {
        setPrompt(a.prompt);
      } else {
        const next = { "strategy.md": a.result.strategy, "voice.md": a.result.voice, "dos-and-donts.md": a.result.dosAndDonts };
        setFiles(next);
        setSaved(next);
        setNote("Written and saved. Read them through and change anything that does not sound like you.");
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy("");
    }
  }

  async function save() {
    setBusy("save");
    setError("");
    try {
      await send("/api/strategy", { file: tab, text: files[tab] }, "PUT");
      setSaved((v) => ({ ...v, [tab]: files[tab] }));
      setNote(`${tab} saved.`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy("");
    }
  }

  async function importPasted() {
    setBusy("import");
    setError("");
    try {
      const r = await send<{ saved: FileName[]; files: Files }>("/api/strategy/import", { text: pasted });
      setFiles(r.files);
      setSaved(r.files);
      setPasted("");
      setPrompt("");
      setNote(`Saved ${r.saved.join(", ")}.`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy("");
    }
  }

  const actions = (
    <aside className={`${s.card} ${s.stack}`}>
      <h2 className={s.h2} style={{ fontSize: 20 }}>
        {anyWritten ? (
          <>
            Keep them <em>current</em>
          </>
        ) : (
          <>
            Write your <em>files</em>
          </>
        )}
      </h2>
      <p className={s.hint}>
        {anyWritten
          ? "Update them after a new pull or new answers. Your edits are kept where they still fit."
          : "Built from your onboarding answers, your latest numbers and the principles."}
      </p>
      <button type="button" className={s.btn} onClick={generate} disabled={busy !== ""}>
        {busy === "gen" ? "Writing, about a minute..." : hasKey ? (anyWritten ? "Update my files" : "Write my files") : "Get the prompt"}
      </button>
      {!hasKey && <span className={s.hint}>No Anthropic key set: you get a prompt for your own Claude.</span>}
      {!hasAnswers && (
        <p className={s.notice}>
          You have not answered the onboarding questions yet. <Link href="/start">Start there</Link> first: the files
          are only as good as your answers.
        </p>
      )}
      {error && <p className={s.error} role="alert">{error}</p>}
      {note && <p className={s.notice} aria-live="polite">{note}</p>}
    </aside>
  );

  return (
    <div className={s.stack}>
      <div className={s.split}>
        <section className={`${s.card} ${s.stack}`}>
          <div className={s.spread}>
            <div className={s.tabs} role="tablist">
              {FILES.map((f) => (
                <button key={f} type="button" role="tab" aria-selected={tab === f} className={s.tab} onClick={() => setTab(f)}>
                  {LABEL[f]}
                  {files[f] !== saved[f] ? " ·" : ""}
                </button>
              ))}
            </div>
            <span className={s.hint}>
              <code>{tab}</code>
            </span>
          </div>
          <textarea
            className={`${s.textarea} ${s.mono}`}
            style={{ minHeight: 460 }}
            value={files[tab]}
            placeholder={`Nothing in ${tab} yet. Use the button on the right, or write it yourself.`}
            onChange={(e) => setFiles((v) => ({ ...v, [tab]: e.target.value }))}
            aria-label={tab}
          />
          <div className={s.spread}>
            <div className={s.row}>
              <button type="button" className={s.btn} disabled={!dirty || busy !== ""} onClick={save}>
                {busy === "save" ? "Saving..." : dirty ? "Save changes" : "Saved"}
              </button>
              <button type="button" className={s.btnQuiet} disabled={!files[tab].trim()} onClick={() => downloadText(tab, files[tab])}>
                Download
              </button>
              <CopyButton text={files[tab]} label="Copy" />
            </div>
            <span className={s.hint}>The same file your Claude reads in the instagram-audit skill.</span>
          </div>
        </section>
        {actions}
      </div>

      {prompt && (
        <section className={`${s.card} ${s.stack}`}>
          <div className={s.spread}>
            <h2 className={s.h2}>1. Copy this into Claude</h2>
            <CopyButton text={prompt} label="Copy prompt" quiet={false} />
          </div>
          <p className={s.hint}>
            Paste it into a new chat on claude.ai or in Claude Code. It already holds your answers, your numbers and the
            principles.
          </p>
          <pre className={`${s.pre} ${s.mono}`}>{prompt}</pre>
          <h2 className={s.h2}>2. Paste the answer back here</h2>
          <p className={s.hint}>
            Paste the whole answer. The lines like <code>=== voice.md ===</code> tell the dashboard which file is which.
          </p>
          <textarea className={`${s.textarea} ${s.mono}`} rows={10} value={pasted} onChange={(e) => setPasted(e.target.value)} />
          <div className={s.row}>
            <button type="button" className={s.btn} disabled={!pasted.trim() || busy !== ""} onClick={importPasted}>
              {busy === "import" ? "Saving..." : "Save the three files"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
