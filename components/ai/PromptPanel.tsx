"use client";

import { CopyButton } from "./Copy";
import s from "./ui.module.css";

/** Shown when no Anthropic key is set: the full prompt to paste into the member's own Claude. */
export function PromptPanel({ prompt, children }: { prompt: string; children?: React.ReactNode }) {
  return (
    <section className={`${s.card} ${s.stack}`} aria-live="polite">
      <div className={s.spread}>
        <h2 className={s.h2}>Run this in your own Claude</h2>
        <CopyButton text={prompt} label="Copy prompt" quiet={false} />
      </div>
      <p className={s.hint}>
        No Anthropic key is set on this dashboard, so nothing was sent anywhere. Copy the prompt, paste it into Claude
        (claude.ai or Claude Code), and read the answer there. Add <code>ANTHROPIC_API_KEY</code> in Vercel to run it
        here instead.
      </p>
      <pre className={`${s.pre} ${s.mono}`}>{prompt}</pre>
      {children}
    </section>
  );
}
