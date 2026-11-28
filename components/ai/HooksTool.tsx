"use client";

import { useState } from "react";
import { CAPTION_LABELS, CAPTION_TYPES, type HooksResult } from "@/lib/ai/tools";
import { askAi } from "./call";
import { CopyButton } from "./Copy";
import { IconQuote } from "../dash/icons";
import { PromptPanel } from "./PromptPanel";
import { ToolEmpty } from "./ToolEmpty";
import s from "./ui.module.css";

const FORMATS = ["Reel", "Carousel", "Single image", "Not sure"];

export default function HooksTool() {
  const [idea, setIdea] = useState("");
  const [format, setFormat] = useState("Reel");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [prompt, setPrompt] = useState("");
  const [r, setR] = useState<HooksResult | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const a = await askAi<HooksResult>("/api/tools/hooks", { idea, format: format === "Not sure" ? "" : format });
      if (a.kind === "prompt") {
        setPrompt(a.prompt);
        setR(null);
      } else {
        setPrompt("");
        setR(a.result);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={s.tool}>
      <form className={`${s.card} ${s.toolForm}`} onSubmit={submit}>
        <label className={s.field}>
          <span className={s.label}>Your idea</span>
          <span className={s.hint}>One post, in a sentence or two. Rough is fine.</span>
          <textarea
            className={s.textarea}
            maxLength={1200}
            required
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            placeholder="How I plan five weeknight dinners in 10 minutes on a Sunday"
          />
        </label>
        <div className={s.field} role="group" aria-label="Format">
          <span className={s.label}>Format</span>
          <div className={s.chips}>
            {FORMATS.map((f) => (
              <button key={f} type="button" className={s.chip} aria-pressed={format === f} onClick={() => setFormat(f)}>
                {f}
              </button>
            ))}
          </div>
        </div>
        {error && <p className={s.error} role="alert">{error}</p>}
        <button className={s.btn} disabled={busy || !idea.trim()}>
          {busy ? "Writing..." : r ? "Write new ones" : "Write hooks and captions"}
        </button>
      </form>

      <div className={s.toolOut}>
        {prompt && <PromptPanel prompt={prompt} />}

        {!prompt && !r && (
          <ToolEmpty
            icon={<IconQuote />}
            busy={busy}
            title="Your hooks show up here"
            line="Five hooks and four captions, written in your voice."
          />
        )}

        {r && (
          <>
            <section className={`${s.card} ${s.stack}`} aria-live="polite">
              <h2 className={s.h2}>
                Five <em>hooks</em>
              </h2>
              <ol className={s.items}>
                {r.hooks.map((h, i) => (
                  <li key={i}>
                    <div className={s.stack} style={{ gap: 4 }}>
                      <div className={s.spread} style={{ alignItems: "flex-start", flexWrap: "nowrap" }}>
                        <strong>{h.onScreen}</strong>
                        <CopyButton text={`${h.onScreen}\n${h.spoken}`} />
                      </div>
                      <span>Say: {h.spoken}</span>
                      <span className={s.hint}>{h.why}</span>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
            <div className={s.grid2}>
              {CAPTION_TYPES.map((t) => (
                <section key={t} className={`${s.card} ${s.stack}`}>
                  <div className={s.spread}>
                    <h2 className={s.h2}>{CAPTION_LABELS[t].title}</h2>
                    <CopyButton text={r.captions[t]} />
                  </div>
                  <p className={s.hint}>{CAPTION_LABELS[t].line}</p>
                  <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{r.captions[t]}</p>
                </section>
              ))}
            </div>
            <p className={s.hint}>Anything in [square brackets] is a detail only you know. Fill it in before you post.</p>
          </>
        )}
      </div>
    </div>
  );
}
