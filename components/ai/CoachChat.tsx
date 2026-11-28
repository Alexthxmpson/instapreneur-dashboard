"use client";

import { useEffect, useRef, useState } from "react";
import { IconArrowUp } from "../dash/icons";
import { send } from "./call";
import { CopyButton, downloadText } from "./Copy";
import s from "./ui.module.css";

type Msg = { role: "user" | "assistant"; content: string };
const KEY = "ia_coach_chat";
const MARK = "\u0000GUARDRAIL";
const HIDDEN = "That answer broke one of our content rules, so it was hidden. Please ask again, maybe in other words.";

const STARTERS = [
  "What should I fix first on my account?",
  "Give me 5 post ideas for this week from my pillars.",
  "My last reel did worse than normal. Why, and what do I change?",
  "How do I get my first conversations without being pushy?",
];

function load(): Msg[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function store(msgs: Msg[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(msgs.slice(-60)));
  } catch {
    // storage blocked: the chat still works for this visit
  }
}

export default function CoachChat({ hasKey }: { hasKey: boolean }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [noKey, setNoKey] = useState(!hasKey);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => setMsgs(load()), []);
  // Keep the newest message in view inside the panel, without scrolling the page itself.
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    const history: Msg[] = [...msgs, { role: "user", content: q }];
    setMsgs([...history, { role: "assistant", content: "" }]);
    setText("");
    setBusy(true);
    setError("");
    let answer = "";
    try {
      const res = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });
      if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => ({}))) as { error?: string; noKey?: boolean };
        if (data.noKey) setNoKey(true);
        throw new Error(data.error || "The coach could not answer. Please try again.");
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += dec.decode(value, { stream: true });
        const shown = answer.replace(MARK, "");
        setMsgs([...history, { role: "assistant", content: shown }]);
      }
      const final: Msg[] = [...history, { role: "assistant", content: answer.includes(MARK) ? HIDDEN : answer }];
      setMsgs(final);
      store(final);
    } catch (err) {
      setMsgs(history);
      store(history);
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function clear() {
    setMsgs([]);
    store([]);
  }

  return (
    <div className={s.stack}>
      {noKey && <ProjectPack />}

      {!noKey && (
        <section className={`${s.card} ${s.chatPanel}`}>
          <div className={s.chatScroll} ref={scroller}>
            <div className={s.chat} aria-live="polite">
              {msgs.length === 0 && (
                <div className={s.chatEmpty}>
                  <p className={s.hint}>Ask anything about your account. A few to start with:</p>
                  <div className={s.starters}>
                    {STARTERS.map((q) => (
                      <button key={q} type="button" className={s.starter} onClick={() => ask(q)}>
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {msgs.map((m, i) => (
                <div key={i} className={`${s.bubble} ${m.role === "user" ? s.me : s.coach}`}>
                  {m.content || (busy && i === msgs.length - 1 ? "Thinking..." : "")}
                </div>
              ))}
            </div>
          </div>
          <div className={s.chatFoot}>
            {error && <p className={s.error} role="alert">{error}</p>}
            <form
              className={s.composer}
              onSubmit={(e) => {
                e.preventDefault();
                void ask(text);
              }}
            >
              <textarea
                className={s.textarea}
                value={text}
                rows={1}
                maxLength={6000}
                placeholder="Ask the coach"
                aria-label="Your question"
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void ask(text);
                  }
                }}
              />
              <button className={s.send} disabled={busy || !text.trim()} aria-label={busy ? "Waiting for the answer" : "Ask"}>
                <IconArrowUp />
              </button>
            </form>
            <div className={s.spread}>
              <span className={s.hint}>The chat stays in this browser only. Runs on your own Anthropic key.</span>
              {msgs.length > 0 && (
                <button type="button" className={s.linkBtn} onClick={clear}>
                  Clear chat
                </button>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

type Pack = { instructions: string; files: { name: string; content: string }[] };

/** No key: everything needed to run the same coach in a claude.ai Project. */
function ProjectPack() {
  const [pack, setPack] = useState<Pack | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/coach/pack")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Could not load the files."))))
      .then(setPack)
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <section className={`${s.card} ${s.stack}`}>
      <span className={s.kicker}>No key needed</span>
      <h2 className={s.h2}>Run the coach in a Claude Project</h2>
      <p className={s.hint}>
        No Anthropic key is set on this dashboard. You can get the same coach for free inside claude.ai:
      </p>
      <ol className={s.steps}>
        <li>On claude.ai, open Projects and create a new project called &quot;Ask Alex&quot;.</li>
        <li>Copy the instructions below into the project&apos;s instructions.</li>
        <li>Download the files below and add them to the project&apos;s knowledge.</li>
        <li>Start a chat in the project and ask your question. Come back and download fresh files after each weekly pull.</li>
      </ol>
      {error && <p className={s.error}>{error}</p>}
      {pack && (
        <>
          <div className={s.spread}>
            <span className={s.label}>Instructions</span>
            <CopyButton text={pack.instructions} label="Copy instructions" quiet={false} />
          </div>
          <pre className={`${s.pre} ${s.mono}`}>{pack.instructions}</pre>
          <div className={s.spread}>
            <span className={s.label}>Files ({pack.files.length})</span>
            <button
              type="button"
              className={s.btnQuiet}
              onClick={() => pack.files.forEach((f, i) => setTimeout(() => downloadText(f.name, f.content), i * 250))}
            >
              Download all
            </button>
          </div>
          <ul className={s.files}>
            {pack.files.map((f) => (
              <li key={f.name}>
                <button type="button" onClick={() => downloadText(f.name, f.content)}>
                  {f.name}
                  <span>Download</span>
                </button>
              </li>
            ))}
          </ul>
          <p className={s.hint}>
            Add <code>ANTHROPIC_API_KEY</code> in your Vercel project settings to chat right here instead.
          </p>
        </>
      )}
    </section>
  );
}
