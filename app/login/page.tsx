import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Lockup } from "@/components/dash/Brand";
import LoginForm from "@/components/dash/LoginForm";
import { Ring } from "@/components/dash/ui";
import { gateConfigured } from "@/lib/auth";
import { isMember } from "@/lib/session";

export const metadata: Metadata = { title: "Log in" };

// The preview on the right uses made-up example numbers, labelled as such, never a real account.
const CELLS = [
  { label: "Momentum", value: "3", unit: "of 5", share: 0.6, tone: "good" as const, word: "Healthy" },
  { label: "Follower reach", value: "7.4%", share: 0.074, tone: "mid" as const, word: "Room to grow" },
  { label: "Profile conversion", value: "5.1%", share: 0.051, tone: "mid" as const, word: "Room to grow" },
];
const FIXES = ["Open your next Reel on the result, not the setup.", "Pin the post people sent most this month."];

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await isMember()) redirect(next || "/");
  return (
    <div className="login">
      <section className="login-main">
        <Lockup size="lg" />
        <div className="login-copy">
          <span className="label-mono">Your private dashboard</span>
          <h1 className="display">
            Your Instagram, against your <em>own</em> normal.
          </h1>
          <p className="lead">Your numbers, your strategy and your tools in one place. Nobody else sees it.</p>
        </div>
        {gateConfigured() ? (
          <LoginForm next={next || "/"} />
        ) : (
          <p className="error">
            This dashboard has no password yet. Add DASHBOARD_PASSWORD to the environment variables in Vercel, then
            redeploy.
          </p>
        )}
        <p className="login-foot">Suggestions, not promises. Make your own content.</p>
      </section>
      <aside className="login-side" aria-label="A preview of the dashboard with example numbers">
        <div className="lp">
          <span className="label-mono">Preview · example numbers</span>
          <p className="lp-title">
            3 of your last 5 Reels beat your <em>normal</em>.
          </p>
          <div className="lp-cells">
            {CELLS.map((c) => (
              <div className="lp-cell" key={c.label}>
                <div className="lp-cell-top">
                  <span>{c.label}</span>
                  <Ring share={c.share} tone={c.tone} />
                </div>
                <p className="lp-value">
                  {c.value}
                  {c.unit && <small> {c.unit}</small>}
                </p>
                <span className={`tone tone-${c.tone}`}>{c.word}</span>
              </div>
            ))}
          </div>
          <div className="lp-panel">
            <p className="lp-panel-title">
              What to <em>work on</em>
            </p>
            <ol>
              {FIXES.map((f, i) => (
                <li key={f}>
                  <span className="lp-num">{String(i + 1).padStart(2, "0")}</span>
                  {f}
                </li>
              ))}
            </ol>
          </div>
        </div>
        <p className="login-sign">let&apos;s grow together</p>
      </aside>
    </div>
  );
}
