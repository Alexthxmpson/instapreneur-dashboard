"use client";

import { useState } from "react";
import type { StoriesResult } from "@/lib/ai/tools";
import { askAi } from "./call";
import { CopyButton } from "./Copy";
import { IconStory } from "../dash/icons";
import { PromptPanel } from "./PromptPanel";
import { ToolEmpty } from "./ToolEmpty";
import s from "./ui.module.css";

const STAGE: Record<string, string> = {
  attention: "Attention",
  value: "Value",
  relatable: "Relatable",
  "next step": "Next step",
};

export default function StoriesTool() {
  const [topic, setTopic] = useState("");
  const [nextStep, setNextStep] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [prompt, setPrompt] = useState("");
  const [r, setR] = useState<StoriesResult | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const a = await askAi<StoriesResult>("/api/tools/stories", { topic, nextStep });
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

  const asText = r
    ? `${r.sequence.map((f, i) => `${i + 1}. ${STAGE[f.stage]}: ${f.frame} (sticker: ${f.sticker})`).join("\n")}\n\n${r.week
        .map((d) => `${d.day} (${d.type}): ${d.idea}`)
        .join("\n")}`
    : "";

  return (
    <div className={s.tool}>
      <form className={`${s.card} ${s.toolForm}`} onSubmit={submit}>
        <label className={s.field}>
          <span className={s.label}>Topic</span>
          <span className={s.hint}>What the stories are about today.</span>
          <textarea
            className={s.textarea}
            style={{ minHeight: 80 }}
            maxLength={600}
            required
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Why I stopped planning seven dinners a week"
          />
        </label>
        <label className={s.field}>
          <span className={s.label}>Next step for viewers (optional)</span>
          <span className={s.hint}>A keyword to send you, or your link. Leave empty to end on a question.</span>
          <input className={s.input} maxLength={200} value={nextStep} onChange={(e) => setNextStep(e.target.value)} placeholder="Send me DINNER" />
        </label>
        {error && <p className={s.error} role="alert">{error}</p>}
        <button className={s.btn} disabled={busy || !topic.trim()}>
          {busy ? "Planning..." : r ? "Plan again" : "Plan my stories"}
        </button>
      </form>

      <div className={s.toolOut}>
        {prompt && <PromptPanel prompt={prompt} />}

        {!prompt && !r && (
          <ToolEmpty
            icon={<IconStory />}
            busy={busy}
            title="Your stories show up here"
            line="Today's sequence frame by frame, and a plan for the next seven days."
          />
        )}

        {r && (
          <>
            <section className={`${s.card} ${s.stack}`} aria-live="polite">
              <div className={s.spread}>
                <h2 className={s.h2}>
                  Today&apos;s <em>sequence</em>
                </h2>
                <CopyButton text={asText} label="Copy all" />
              </div>
              <ol className={s.items}>
                {r.sequence.map((f, i) => (
                  <li key={i}>
                    <div className={s.stack} style={{ gap: 2 }}>
                      <span className={s.modeMeta}>{STAGE[f.stage]}</span>
                      <span>{f.frame}</span>
                      {f.sticker && f.sticker !== "none" && <span className={s.hint}>Sticker: {f.sticker}</span>}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
            <section className={`${s.card} ${s.stack}`}>
              <h2 className={s.h2}>
                The next <em>7 days</em>
              </h2>
              <ul className={s.days}>
                {r.week.map((d) => (
                  <li key={d.day}>
                    <span className={s.dayName}>
                      <strong>{d.day}</strong>
                      <span className={s.hint}>{d.type}</span>
                    </span>
                    <span>{d.idea}</span>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
