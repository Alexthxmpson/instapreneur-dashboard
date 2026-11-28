"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { OnboardingFile } from "@/lib/ai/content";
import { type Answers, answered, flagsFor, steps } from "@/lib/ai/onboarding";
import type { OnboardingAnswers } from "@/lib/types";
import { send } from "./call";
import s from "./ui.module.css";

type Mode = "quick" | "deep";

export default function StartFlow({
  file,
  saved,
  justStarting,
  prefill,
}: {
  file: OnboardingFile;
  saved: OnboardingAnswers | null;
  justStarting: boolean | null;
  prefill: Record<string, string>;
}) {
  const [mode, setMode] = useState<Mode | null>(saved?.mode ?? null);
  const [answers, setAnswers] = useState<Answers>(saved?.answers ?? {});
  const [status, setStatus] = useState<"" | "saving" | "saved" | "error">("");
  const flags = useMemo(() => flagsFor(answers, justStarting), [answers, justStarting]);
  const list = useMemo(() => (mode ? steps(file, mode, answers, flags) : []), [file, mode, answers, flags]);

  // Resume at the first question not yet answered or skipped.
  const firstOpen = list.findIndex((st) => !(st.q.id in answers));
  const [index, setIndex] = useState<number>(firstOpen === -1 ? list.length : firstOpen);
  const done = mode !== null && index >= list.length;
  const step = done ? null : list[index];

  async function save(next: Answers, nextMode: Mode) {
    setStatus("saving");
    try {
      await send("/api/onboarding", { mode: nextMode, answers: next }, "PUT");
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  }

  function pickMode(m: Mode) {
    setMode(m);
    const l = steps(file, m, answers, flagsFor(answers, justStarting));
    const open = l.findIndex((st) => !(st.q.id in answers));
    setIndex(open === -1 ? l.length : open);
    void save(answers, m);
  }

  function answer(id: string, value: string | string[]) {
    const next = { ...answers, [id]: value };
    setAnswers(next);
    void save(next, mode!);
    // The list can change after this answer (branching); find this question again, then move on.
    const l = steps(file, mode!, next, flagsFor(next, justStarting));
    const at = l.findIndex((st) => st.q.id === id);
    const open = l.findIndex((st, j) => j > at && !(st.q.id in next));
    setIndex(open === -1 ? l.length : open);
  }

  if (!file.groups.length) {
    return <p className={s.error}>The onboarding questions are missing (content/onboarding.json).</p>;
  }

  if (!mode) {
    const modes = file.modes;
    return (
      <div className={s.stack}>
        <div className={s.grid2}>
          {(["quick", "deep"] as const).map((m) => (
            <button key={m} type="button" className={`${s.option} ${s.modeCard}`} onClick={() => pickMode(m)}>
              <span className={s.modeMeta}>About {modes?.[m]?.minutes ?? (m === "quick" ? 7 : 15)} minutes</span>
              <span className={s.modeTitle}>{modes?.[m]?.title ?? (m === "quick" ? "Quick" : "Deep")}</span>
              <p className={s.hint} style={{ fontSize: "0.96rem" }}>
                {m === "quick"
                  ? "Only the must-have questions. Enough for a first strategy."
                  : "Every question, including what you love, what you are good at and what you have lived through. Gives a sharper strategy and voice."}
              </p>
            </button>
          ))}
        </div>
        <p className={s.hint}>One question per screen. Rough answers are fine, and you can skip any question.</p>
      </div>
    );
  }

  const pct = list.length ? Math.round((Math.min(index, list.length) / list.length) * 100) : 100;

  return (
    <div className={`${s.flow} ${s.flowCard}`}>
      <div className={s.flowTop}>
      <div className={s.progress} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Progress">
        <span style={{ width: `${pct}%` }} />
      </div>
      <div className={s.spread}>
        <span className={s.hint}>
          {done ? "All done" : `Question ${index + 1} of ${list.length} · ${step!.groupTitle}`}
        </span>
        <span className={s.hint} aria-live="polite">
          {status === "saving" ? "Saving..." : status === "saved" ? "Saved" : status === "error" ? "Not saved, check your connection" : ""}
        </span>
      </div>
      </div>

      {step && (
        <QuestionCard
          key={step.q.id}
          step={step}
          value={answers[step.q.id]}
          prefill={step.q.prefill ? prefill[step.q.prefill] : undefined}
          onAnswer={(v) => answer(step.q.id, v)}
          onSkip={() => answer(step.q.id, "")}
          onBack={index > 0 ? () => setIndex(index - 1) : undefined}
        />
      )}

      {done && (
        <Summary
          list={list}
          answers={answers}
          mode={mode}
          onEdit={(i) => setIndex(i)}
          onDeep={mode === "quick" ? () => pickMode("deep") : undefined}
        />
      )}
    </div>
  );
}

function QuestionCard({
  step,
  value,
  prefill,
  onAnswer,
  onSkip,
  onBack,
}: {
  step: ReturnType<typeof steps>[number];
  value: string | string[] | undefined;
  prefill?: string;
  onAnswer: (v: string | string[]) => void;
  onSkip: () => void;
  onBack?: () => void;
}) {
  const { q, important } = step;
  const initialText = typeof value === "string" && value ? value : prefill ?? "";
  const [text, setText] = useState(initialText);
  const [picked, setPicked] = useState<string[]>(Array.isArray(value) ? value : []);
  const [nudge, setNudge] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  function skip() {
    if (important && !nudge) {
      setNudge(true);
      return;
    }
    onSkip();
  }

  return (
    <section className={s.question} aria-labelledby={`q-${q.id}`}>
      <h2 id={`q-${q.id}`} className={s.qText}>
        {q.text}
      </h2>
      {q.example && <p className={s.qExample}>Like: {q.example}</p>}
      {prefill && !value && <p className={s.notice}>Filled in from your account. Check it, then go on.</p>}

      {q.type === "text" && (
        <form
          className={s.stack}
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) onAnswer(text.trim());
          }}
        >
          <textarea
            ref={ref}
            className={s.textarea}
            value={text}
            maxLength={4000}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && text.trim()) onAnswer(text.trim());
            }}
            aria-labelledby={`q-${q.id}`}
          />
          <div className={s.spread}>
            <span className={s.hint}>Cmd or Ctrl + Enter to go on</span>
            <button className={s.btn} disabled={!text.trim()}>
              Next
            </button>
          </div>
        </form>
      )}

      {q.type === "choice" && (
        <div className={s.options} role="group" aria-labelledby={`q-${q.id}`}>
          {(q.options ?? []).map((o) => (
            <button key={o} type="button" className={s.option} aria-pressed={value === o} onClick={() => onAnswer(o)}>
              {o}
            </button>
          ))}
        </div>
      )}

      {q.type === "scale" && (
        <div className={s.scale} role="group" aria-labelledby={`q-${q.id}`}>
          {Array.from({ length: 10 }, (_, i) => String(i + 1)).map((o) => (
            <button key={o} type="button" className={s.option} aria-pressed={value === o} onClick={() => onAnswer(o)}>
              {o}
            </button>
          ))}
        </div>
      )}

      {q.type === "multi" && (
        <div className={s.stack}>
          <div className={s.options} role="group" aria-labelledby={`q-${q.id}`}>
            {(q.options ?? []).map((o) => {
              const on = picked.includes(o);
              const none = /^none/i.test(o);
              return (
                <button
                  key={o}
                  type="button"
                  className={s.option}
                  aria-pressed={on}
                  onClick={() =>
                    setPicked((p) =>
                      on ? p.filter((x) => x !== o) : none ? [o] : [...p.filter((x) => !/^none/i.test(x)), o],
                    )
                  }
                >
                  {o}
                </button>
              );
            })}
          </div>
          <div className={s.spread}>
            <span className={s.hint}>Pick all that fit.</span>
            <button type="button" className={s.btn} disabled={!picked.length} onClick={() => onAnswer(picked)}>
              Next
            </button>
          </div>
        </div>
      )}

      {nudge && (
        <p className={s.notice}>
          This one shapes your strategy the most. A rough answer is better than none, but skipping is fine too.
        </p>
      )}
      <div className={s.flowFoot}>
        {onBack ? (
          <button type="button" className={s.linkBtn} onClick={onBack}>
            Back
          </button>
        ) : (
          <span />
        )}
        <button type="button" className={s.linkBtn} onClick={skip}>
          {nudge ? "Skip anyway" : "Skip"}
        </button>
      </div>
    </section>
  );
}

function Summary({
  list,
  answers,
  mode,
  onEdit,
  onDeep,
}: {
  list: ReturnType<typeof steps>;
  answers: Answers;
  mode: Mode;
  onEdit: (i: number) => void;
  onDeep?: () => void;
}) {
  const count = list.filter((st) => answered(answers[st.q.id])).length;
  return (
    <section className={`${s.card} ${s.stack}`}>
      <h2 className={s.h2}>Thanks, that is everything for the {mode} version</h2>
      <p className={s.hint}>
        You answered {count} of {list.length}. Your answers are saved. Next, turn them into your strategy, voice and
        do&apos;s and don&apos;ts.
      </p>
      <div className={s.row}>
        <Link href="/strategy" className={s.btn}>
          Write my strategy
        </Link>
        {onDeep && (
          <button type="button" className={s.btnQuiet} onClick={onDeep}>
            Answer the deep questions too
          </button>
        )}
      </div>
      <details>
        <summary>Check or change your answers</summary>
        <ol className={s.list} style={{ marginTop: 12 }}>
          {list.map((st, i) => {
            const a = answers[st.q.id];
            const text = Array.isArray(a) ? a.join(", ") : a;
            return (
              <li key={st.q.id}>
                <div className={s.label}>{st.q.text}</div>
                <div className={s.spread}>
                  <span className={s.hint}>{text?.trim() ? text : "Skipped"}</span>
                  <button type="button" className={s.linkBtn} onClick={() => onEdit(i)}>
                    Change
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      </details>
    </section>
  );
}
