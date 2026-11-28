"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { NicheInput, NicheResult } from "@/lib/niche";
import { NICHE_RUBRIC } from "@/lib/rubrics";
import { askAi } from "./ai/call";
import { PromptPanel } from "./ai/PromptPanel";
import { ToolEmpty } from "./ai/ToolEmpty";
import s from "./ai/ui.module.css";
import { IconTarget } from "./dash/icons";
import type { ToolResponse } from "./api";
import { RubricRow, TotalBar } from "./Score";

const EFFORT_LABEL = { easy: "Easy to keep up daily", medium: "Some effort daily", hard: "Hard to keep up daily" };

export default function NicheTool({ timeOptions, faceOptions }: { timeOptions: string[]; faceOptions: string[] }) {
  const [form, setForm] = useState({
    interests: "",
    skills: "",
    timePerDay: "",
    showFace: "",
    language: "English",
    country: "",
    mightSell: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [prompt, setPrompt] = useState("");
  const [data, setData] = useState<ToolResponse<NicheResult> | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await askAi<NicheResult>("/api/tools/niche", form as NicheInput);
      if (res.kind === "prompt") {
        setPrompt(res.prompt);
        setData(null);
      } else {
        setPrompt("");
        setData({ result: res.result, remaining: res.remaining });
      }
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function remember(niche: string) {
    try {
      localStorage.setItem("ia_niche", niche);
    } catch {
      // storage blocked: the link still carries the niche
    }
  }

  return (
    <div className={`${s.page} ${s.wide}`}>
      <header className={s.head}>
        <h1>
          Pick your <em>niche</em>
        </h1>
        <p className={s.lead}>
          Answer six quick questions. You get 3 niche ideas, each scored with the 10-point niche score, and
          the one to start with.
        </p>
      </header>

      <div className={s.tool}>

      <form className={`card stack-sm ${s.toolForm}`} onSubmit={submit}>
        <label className="field">
          <span className="label">What are you into?</span>
          <span className="hint">Hobbies, topics you read about, things friends ask you about.</span>
          <textarea rows={2} maxLength={400} value={form.interests} onChange={set("interests")} required
            placeholder="Cooking, running, saving money, my dog" />
        </label>
        <label className="field">
          <span className="label">Your job or skills</span>
          <span className="hint">What you do for work, or what you are good at.</span>
          <textarea rows={2} maxLength={400} value={form.skills} onChange={set("skills")} required
            placeholder="Nurse, good at staying organised, speak Spanish" />
        </label>

        <fieldset className="field">
          <legend className="label">Time per day for Instagram</legend>
          <div className="choices">
            {timeOptions.map((o) => (
              <label key={o} className="choice">
                <input type="radio" name="time" value={o} checked={form.timePerDay === o} onChange={set("timePerDay")} required />
                <span>{o}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="field">
          <legend className="label">Happy to show your face?</legend>
          <div className="choices choices-3">
            {faceOptions.map((o) => (
              <label key={o} className="choice">
                <input type="radio" name="face" value={o} checked={form.showFace === o} onChange={set("showFace")} required />
                <span>{o}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="row-2">
          <label className="field">
            <span className="label">Language you post in</span>
            <input maxLength={60} value={form.language} onChange={set("language")} required />
          </label>
          <label className="field">
            <span className="label">Country you live in</span>
            <input maxLength={60} value={form.country} onChange={set("country")} required placeholder="United Kingdom" />
          </label>
        </div>

        <label className="field">
          <span className="label">
            Something you might offer one day <span className="optional">optional</span>
          </span>
          <span className="hint">A guide, a service, coaching. Not sure yet is fine.</span>
          <input maxLength={300} value={form.mightSell} onChange={set("mightSell")} placeholder="A simple meal plan" />
        </label>

        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>
          {busy ? "Finding your niches..." : data ? "Try again with these answers" : "Show my 3 niches"}
        </button>
      </form>

      <div className={s.toolOut}>
      {prompt && <PromptPanel prompt={prompt} />}

      {!prompt && !data && (
        <ToolEmpty icon={<IconTarget />} busy={busy} title="Your 3 niches show up here" line="Each one scored out of 10, with five post ideas and the one to start with." busyLine="This takes about 15 seconds." />
      )}

      {data && (
        <div ref={resultsRef} className="stack" aria-live="polite">
          <div className="callout">
            <span className="callout-kicker">Our pick: option {data.result.recommendation.pick}</span>
            <p>{data.result.recommendation.reason}</p>
          </div>

          {data.result.niches.map((n, i) => {
            const picked = data.result.recommendation.pick === i + 1;
            return (
              <article key={i} className={`card niche${picked ? " niche-picked" : ""}`}>
                <div className="niche-head">
                  <div>
                    <span className="niche-num">Option {i + 1}{picked ? " · Start here" : ""}</span>
                    <h2>{n.name}</h2>
                  </div>
                  <div className="score-big" aria-label={`Score ${n.total} out of 10`}>
                    {n.total}
                    <small>/10</small>
                  </div>
                </div>
                <TotalBar total={n.total} label="Niche score" neutral />
                <p className="page-line">{n.pageLine}</p>

                <h3>The 10-point score</h3>
                <ul className="rubric">
                  {NICHE_RUBRIC.map((q) => (
                    <RubricRow key={q.key} label={q.label} answer={q.answers[n.scores[q.key]]} points={n.scores[q.key]} />
                  ))}
                </ul>

                <h3>Who it is for</h3>
                <p>{n.audience}</p>

                <h3>
                  Daily content: <span className={`pill pill-${n.dailyEffort}`}>{EFFORT_LABEL[n.dailyEffort]}</span>
                </h3>
                <p className="muted">{n.effortNote}</p>

                <h3>5 post ideas</h3>
                <ol className="ideas">
                  {n.postIdeas.map((p, j) => <li key={j}>{p}</li>)}
                </ol>

                <Link
                  className="btn btn-quiet"
                  href={`/tools/post-check?niche=${encodeURIComponent(n.name)}`}
                  onClick={() => remember(n.name)}
                >
                  Use this niche to check a post
                </Link>
              </article>
            );
          })}
          <details className="card how">
            <summary>How the score works</summary>
            <p className="muted">Each question gets 0, 1 or 2 points. Pick the highest score. Tie? Pick the one you are more excited about.</p>
            <ul className="how-list">
              {NICHE_RUBRIC.map((q) => (
                <li key={q.key}>
                  <strong>{q.label}:</strong> {q.question}
                </li>
              ))}
            </ul>
            <p className="muted">
              Demand and later offer are the AI&apos;s best guess. Check demand yourself: can you find 10 active accounts
              with real comments?
            </p>
          </details>
          <p className="hint center">{data.remaining} AI runs left today.</p>
        </div>
      )}
      </div>
      </div>
    </div>
  );
}
