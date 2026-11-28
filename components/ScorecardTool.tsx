"use client";

import { useEffect, useRef, useState } from "react";
import { POST_GATE, POST_RUBRIC, VERDICTS } from "@/lib/rubrics";
import type { ScorecardInput, ScorecardResult } from "@/lib/scorecard";
import { askAi } from "./ai/call";
import { PromptPanel } from "./ai/PromptPanel";
import { ToolEmpty } from "./ai/ToolEmpty";
import s from "./ai/ui.module.css";
import { IconCheckCircle } from "./dash/icons";
import type { ToolResponse } from "./api";
import { RubricRow, TotalBar } from "./Score";

const FORMATS: { value: ScorecardInput["format"]; label: string }[] = [
  { value: "Reel", label: "Reel" },
  { value: "Carousel", label: "Carousel" },
  { value: "Single image", label: "Single" },
  { value: "", label: "Not sure" },
];

export default function ScorecardTool({ initialNiche }: { initialNiche: string }) {
  const [form, setForm] = useState<ScorecardInput>({ idea: "", hook: "", format: "", niche: initialNiche });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [prompt, setPrompt] = useState("");
  const [data, setData] = useState<ToolResponse<ScorecardResult> | null>(null);
  const [copied, setCopied] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialNiche) return;
    try {
      const saved = localStorage.getItem("ia_niche");
      if (saved) setForm((f) => (f.niche ? f : { ...f, niche: saved }));
    } catch {
      // storage blocked: niche stays empty
    }
  }, [initialNiche]);

  const set = (k: keyof ScorecardInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setCopied(false);
    try {
      const res = await askAi<ScorecardResult>("/api/tools/post-check", form);
      if (res.kind === "prompt") {
        setPrompt(res.prompt);
        setData(null);
        return;
      }
      setPrompt("");
      setData({ result: res.result, remaining: res.remaining });
      try {
        if (form.niche) localStorage.setItem("ia_niche", form.niche);
      } catch {
        // ignore
      }
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function copyHook(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const r = data?.result;

  return (
    <div className={`${s.page} ${s.wide}`}>
      <header className={s.head}>
        <h1>
          Post this or <em>not</em>?
        </h1>
        <p className={s.lead}>
          Paste your idea or caption. It runs the post scorecard: is it yours, then five questions, 0 to 2
          points each. You get a verdict and the 3 fixes that matter most.
        </p>
      </header>

      <div className={s.tool}>

      <form className={`card stack-sm ${s.toolForm}`} onSubmit={submit}>
        <label className="field">
          <span className="label">Your post idea or caption</span>
          <textarea rows={6} maxLength={2200} value={form.idea} onChange={set("idea")} required
            placeholder="Reel showing how I make a 20-minute dinner after work. Caption: Here is what I cook on busy Tuesdays..." />
        </label>
        <label className="field">
          <span className="label">
            Hook <span className="optional">optional</span>
          </span>
          <span className="hint">The first line or the text on screen in the first second.</span>
          <input maxLength={300} value={form.hook} onChange={set("hook")} placeholder="The dinner I make when I have zero energy" />
        </label>

        <fieldset className="field">
          <legend className="label">Format</legend>
          <div className="choices choices-4">
            {FORMATS.map((o) => (
              <label key={o.label} className="choice">
                <input type="radio" name="format" value={o.value} checked={form.format === o.value} onChange={set("format")} />
                <span>{o.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="field">
          <span className="label">
            Your niche and pillars <span className="optional">optional, gives a fairer score</span>
          </span>
          <input
            maxLength={300}
            value={form.niche}
            onChange={set("niche")}
            placeholder="Quick dinners for working parents. Pillars: recipes, prep, tips"
          />
        </label>

        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>
          {busy ? "Scoring your post..." : data ? "Score it again" : "Score my post"}
        </button>
      </form>

      <div className={s.toolOut}>
      {prompt && <PromptPanel prompt={prompt} />}

      {!prompt && !data && (
        <ToolEmpty icon={<IconCheckCircle />} busy={busy} title="Your verdict shows up here" line="A score out of 10, the 3 fixes that matter most and a stronger hook." busyLine="This takes about 10 seconds." />
      )}

      {r && data && (
        <div ref={resultsRef} className="stack" aria-live="polite">
          <div className={`gate gate-${r.gate.isYours ? "yes" : "no"}`}>
            <span className="gate-q">{POST_GATE.label}</span>
            <strong>{r.gate.isYours ? "Yes" : "No"}</strong>
            <p>{r.gate.reason}</p>
            {!r.gate.isYours && <p>If it is someone else&apos;s video or post, the answer is no, whatever it scores.</p>}
          </div>

          <div className={`verdict verdict-${r.verdict}`}>
            <div>
              <span className="verdict-title">{VERDICTS[r.verdict].title}</span>
              <p>{r.gate.isYours ? VERDICTS[r.verdict].line : "Make it your own post first, using the fixes below."}</p>
            </div>
            <div className="score-big" aria-label={`Score ${r.total} out of 10`}>
              {r.total}
              <small>/10</small>
            </div>
          </div>
          <p className="summary">{r.summary}</p>

          <article className="card">
            <h2>The five questions</h2>
            <TotalBar total={r.total} label="Post score" />
            <ul className="rubric">
              {POST_RUBRIC.map((q) => {
                const a = r.questions.find((x) => x.key === q.key)!;
                return (
                  <RubricRow
                    key={q.key}
                    label={q.label}
                    answer={q.answers[a.points]}
                    points={a.points}
                    note={a.note}
                    flag={r.verdict === "fix" && r.weakest.includes(q.key) ? "Weakest line" : undefined}
                  />
                );
              })}
            </ul>
            <p className="hint">Proven topic is the AI&apos;s best guess. Check two accounts in your niche against their own normal.</p>
          </article>

          <article className="card">
            <h2>Fix these 3 things</h2>
            <ol className="fixes">
              {r.fixes.map((f, i) => (
                <li key={i}>
                  <strong>{f.title}</strong>
                  <p>{f.detail}</p>
                </li>
              ))}
            </ol>
          </article>

          <article className="card hook-card">
            <h2>A stronger hook</h2>
            <p className="hook-text">{r.rewrittenHook}</p>
            <button type="button" className="btn btn-quiet" onClick={() => copyHook(r.rewrittenHook)}>
              {copied ? "Copied" : "Copy hook"}
            </button>
          </article>
          <p className="hint center">{data.remaining} AI runs left today.</p>
        </div>
      )}
      </div>
      </div>
    </div>
  );
}
