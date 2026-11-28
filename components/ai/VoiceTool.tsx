"use client";

import Link from "next/link";
import { useState } from "react";
import type { VoiceResult } from "@/lib/ai/tools";
import { askAi, send } from "./call";
import { CopyButton } from "./Copy";
import { IconWave } from "../dash/icons";
import { PromptPanel } from "./PromptPanel";
import { ToolEmpty } from "./ToolEmpty";
import s from "./ui.module.css";

export default function VoiceTool({ hasVoice }: { hasVoice: boolean }) {
  const [samples, setSamples] = useState<string[]>(["", ""]);
  const [platform, setPlatform] = useState("");
  const [words, setWords] = useState("");
  const [busy, setBusy] = useState<"" | "gen" | "save">("");
  const [error, setError] = useState("");
  const [prompt, setPrompt] = useState("");
  const [voice, setVoice] = useState("");
  const [summary, setSummary] = useState("");
  const [saved, setSaved] = useState(false);

  const filled = samples.filter((x) => x.trim()).length;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy("gen");
    setError("");
    setSaved(false);
    try {
      const a = await askAi<VoiceResult>("/api/tools/voice", { samples, platform, words });
      if (a.kind === "prompt") {
        setPrompt(a.prompt);
      } else {
        setPrompt("");
        setVoice(a.result.voiceMd);
        setSummary(a.result.summary);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy("");
    }
  }

  async function save() {
    if (hasVoice && !saved && !confirm("Replace your current voice.md with this one?")) return;
    setBusy("save");
    setError("");
    try {
      await send("/api/strategy", { file: "voice.md", text: voice }, "PUT");
      setSaved(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy("");
    }
  }

  return (
    <div className={s.tool}>
      <form className={`${s.card} ${s.toolForm}`} onSubmit={submit}>
        {samples.map((v, i) => (
          <label key={i} className={s.field}>
            <span className={s.label}>Sample {i + 1}</span>
            <textarea
              className={s.textarea}
              maxLength={4000}
              value={v}
              onChange={(e) => setSamples((xs) => xs.map((x, j) => (j === i ? e.target.value : x)))}
              placeholder={i === 0 ? "A caption you liked writing" : i === 1 ? "A message where you explain what you do" : "A voice note or video transcript"}
            />
          </label>
        ))}
        {samples.length < 5 && (
          <div style={{ marginTop: -8 }}>
            <button type="button" className={s.linkBtn} onClick={() => setSamples((xs) => [...xs, ""])}>
              + Add another sample
            </button>
          </div>
        )}
        <label className={s.field}>
          <span className={s.label}>Where are these from? (optional)</span>
          <input className={s.input} maxLength={60} value={platform} onChange={(e) => setPlatform(e.target.value)} placeholder="Instagram, WhatsApp, LinkedIn" />
        </label>
        <label className={s.field}>
          <span className={s.label}>Three words a friend would use for how you talk (optional)</span>
          <input className={s.input} maxLength={200} value={words} onChange={(e) => setWords(e.target.value)} placeholder="Calm, funny, direct" />
        </label>
        {error && <p className={s.error} role="alert">{error}</p>}
        <button className={s.btn} disabled={busy !== "" || filled < 2}>
          {busy === "gen" ? "Listening to how you write..." : "Build my voice profile"}
        </button>
        {filled < 2 && <span className={s.hint} style={{ marginTop: -10, textAlign: "center" }}>Paste at least 2 samples.</span>}
      </form>

      <div className={s.toolOut}>
        {prompt && (
          <PromptPanel prompt={prompt}>
            <p className={s.hint}>
              When Claude answers, copy the voice.md part into the Voice tab on <Link href="/strategy">Strategy</Link>.
            </p>
          </PromptPanel>
        )}

        {!prompt && !voice && (
          <ToolEmpty
            icon={<IconWave />}
            busy={busy === "gen"}
            title="Your voice profile shows up here"
            line={hasVoice ? "You already have a voice.md. A new one replaces it only when you save." : "A voice.md that the hooks tool, the coach and your own Claude write from."}
          />
        )}

        {voice && (
          <section className={`${s.card} ${s.stack}`} aria-live="polite">
            <h2 className={s.h2}>
              Your <em>voice.md</em>
            </h2>
            {summary && <p className={s.notice}>{summary}</p>}
            <textarea className={`${s.textarea} ${s.mono}`} style={{ minHeight: 380 }} value={voice} onChange={(e) => { setVoice(e.target.value); setSaved(false); }} aria-label="voice.md" />
            <div className={s.row}>
              <button type="button" className={s.btn} disabled={busy !== "" || saved} onClick={save}>
                {saved ? "Saved as voice.md" : busy === "save" ? "Saving..." : "Save as my voice.md"}
              </button>
              <CopyButton text={voice} />
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
