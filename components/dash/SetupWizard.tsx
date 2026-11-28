"use client";

import Link from "next/link";
import { useState } from "react";
import { postJson } from "../api";

type Step = "token" | "pull" | "done";

export default function SetupWizard({ hasToken, hasSnapshot, demo }: { hasToken: boolean; hasSnapshot: boolean; demo: boolean }) {
  const [step, setStep] = useState<Step>(hasSnapshot ? "done" : hasToken || demo ? "pull" : "token");
  const [token, setToken] = useState("");
  const [userId, setUserId] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fb = token.trim().startsWith("EA");

  async function test(save: boolean) {
    setBusy(true);
    setMsg(null);
    try {
      const r = await postJson<{ username: string; followers: number | null }>("/api/token", { action: save ? "save" : "test", token, userId });
      setMsg({ ok: true, text: `${save ? "Saved. " : ""}This token reads @${r.username}${r.followers !== null ? ` (${r.followers.toLocaleString("en-US")} followers)` : ""}.` });
      if (save) {
        setToken("");
        setStep("pull");
      }
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    }
    setBusy(false);
  }

  async function pull() {
    setBusy(true);
    setMsg(null);
    try {
      const r = await postJson<{ posts: number; username: string; tokenNote?: string }>("/api/pull", {});
      setMsg({ ok: true, text: r.tokenNote ?? `Pulled ${r.posts} posts for @${r.username}.` });
      setStep("done");
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    }
    setBusy(false);
  }

  const cls = (s: Step, order: Step[]) => (step === s ? "step step-now" : order.indexOf(step) > order.indexOf(s) ? "step step-done" : "step");
  const order: Step[] = ["token", "pull", "done"];

  return (
    <ol className="steps">
      <li className="step step-done">
        <span className="step-dot">1</span>
        <div>
          <h2>Password</h2>
          <p className="muted">Done. You're in.</p>
        </div>
      </li>
      <li className={cls("token", order)}>
        <span className="step-dot">2</span>
        <div className="stack-sm">
          <h2>Connect Instagram (read only)</h2>
          {step === "token" ? (
            <>
              <p className="muted">
                Paste the access token from your Meta app (Instagram API with Instagram Login). It starts with IG and lasts 60 days;
                the dashboard refreshes it for you. The dashboard only reads your numbers.
              </p>
              <label className="field">
                <span className="label">Access token</span>
                <input type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} placeholder="IGAA..." />
              </label>
              {fb && (
                <label className="field">
                  <span className="label">Instagram user id</span>
                  <input inputMode="numeric" value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="1784..." />
                  <span className="hint">Facebook-login tokens (EAA...) need your Instagram business account id.</span>
                </label>
              )}
              <div className="btn-row">
                <button type="button" className="btn btn-sm btn-line" disabled={busy || !token.trim()} onClick={() => test(false)}>
                  Test it
                </button>
                <button type="button" className="btn btn-sm" disabled={busy || !token.trim()} onClick={() => test(true)}>
                  {busy ? "Checking..." : "Save token"}
                </button>
              </div>
            </>
          ) : (
            <p className="muted">{demo && !hasToken ? "Demo mode: skipped." : "Token saved."}</p>
          )}
        </div>
      </li>
      <li className={cls("pull", order)}>
        <span className="step-dot">3</span>
        <div className="stack-sm">
          <h2>First pull</h2>
          {step === "pull" ? (
            <>
              <p className="muted">Reads your profile, your last 50 posts and 30 days of account numbers. Takes up to a minute.</p>
              <button type="button" className="btn btn-sm" disabled={busy} onClick={pull}>
                {busy ? "Pulling..." : "Pull my numbers"}
              </button>
            </>
          ) : step === "done" ? (
            <p className="muted">Done. It runs again every day by itself.</p>
          ) : (
            <p className="muted">After the token.</p>
          )}
        </div>
      </li>
      <li className={cls("done", order)}>
        <span className="step-dot">4</span>
        <div className="stack-sm">
          <h2>Tell us about you</h2>
          {step === "done" ? (
            <div className="btn-row">
              <Link className="btn btn-sm" href="/start">
                Start the questions
              </Link>
              <Link className="btn btn-sm btn-line" href="/">
                See my numbers
              </Link>
            </div>
          ) : (
            <p className="muted">15 quick questions so your fixes and strategy fit your page.</p>
          )}
        </div>
      </li>
      {msg && (
        <li>
          <p className={msg.ok ? "ok" : "error"} role="status">
            {msg.text}
          </p>
        </li>
      )}
    </ol>
  );
}
