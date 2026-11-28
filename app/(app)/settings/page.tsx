import { headers } from "next/headers";
import Link from "next/link";
import LogoutButton from "@/components/LogoutButton";
import ConnectClaude from "@/components/dash/ConnectClaude";
import SettingsActions from "@/components/dash/SettingsActions";
import { PageHead, Panel } from "@/components/dash/ui";
import { config } from "@/lib/config";
import { connectorKey } from "@/lib/connector";
import { isDemo } from "@/lib/demo";
import { daysLeft, getToken, maskToken } from "@/lib/instagram";
import { latestSnapshot } from "@/lib/snapshots";
import "../numbers.css";

export const dynamic = "force-dynamic";

export default async function Settings() {
  const demo = isDemo();
  const [rec, latest] = await Promise.all([getToken().catch(() => null), latestSnapshot()]);
  const left = rec ? daysLeft(rec) : null;
  const ig = rec?.token.startsWith("IG") ?? false;
  const blob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
  const { apiKey, model } = config();
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const mcpUrl = `${proto}://${host}/api/mcp`;
  const key = await connectorKey();

  return (
    <>
      <PageHead title="Settings" lead="Your token, your data and the export for your own Claude." />
      {demo && <p className="badge badge-mid" style={{ marginBottom: 16 }}>Demo mode: no token needed</p>}
      <Panel
        title={
          <>
            Connect your <em>Claude</em>
          </>
        }
        note="Use the dashboard from Claude, on your own Claude plan."
        flush
        className="connect-panel"
      >
        <ConnectClaude url={mcpUrl} initialKey={key} />
      </Panel>

      <div className="num-grid">
        <div className="num-stack">
          <Panel title="Instagram" note="The token the dashboard reads your numbers with." flush>
            <div className="rows">
              <div className="set-row">
                <span className="set-k">Token</span>
                <span className="set-v">
                  {rec ? (
                    <>
                      <span className="mono">{maskToken(rec.token)}</span> · {ig ? "Instagram login" : "Facebook login"}
                    </>
                  ) : (
                    "No token yet"
                  )}
                </span>
              </div>
              {rec && (
                <div className="set-row">
                  <span className="set-k">Saved</span>
                  <span className="set-v">
                    {rec.savedAt.slice(0, 10)}
                    {rec.refreshedAt ? `, refreshed ${rec.refreshedAt.slice(0, 10)}` : ""}
                  </span>
                </div>
              )}
              {rec && (
                <div className="set-row">
                  <span className="set-k">Time left</span>
                  <span className="set-v">
                    {left !== null ? (
                      <strong style={{ color: left < 10 ? "var(--low)" : "var(--ink)", fontWeight: 500 }}>{left} days</strong>
                    ) : (
                      "Facebook tokens aren't refreshed here; replace it when it stops working."
                    )}
                  </span>
                </div>
              )}
              <div className="set-row set-row-stack">
                <SettingsActions canRefresh={ig} hasToken={Boolean(rec) || demo} />
                {ig && <p className="hint">The daily pull refreshes the token once it&apos;s a week old, so it shouldn&apos;t run out while the dashboard runs.</p>}
              </div>
              <div className="set-row">
                <span className="set-k">{rec ? "Replace the token" : "Add a token"}</span>
                <Link className="btn btn-sm btn-line" href="/setup">
                  Open setup
                </Link>
              </div>
            </div>
          </Panel>

          <Panel title="Your data" flush>
            <div className="rows">
              <div className="set-row">
                <span className="set-k">Stored in</span>
                <span className="set-v">{blob ? "Your private Vercel Blob store" : "The .data folder on this computer"}</span>
              </div>
              <div className="set-row">
                <span className="set-k">Last pulled</span>
                <span className="set-v">{latest ? latest.snap.pulled : "never"}</span>
              </div>
              <div className="set-row set-row-stack">
                <span className="set-v">
                  Nobody else, us included, can see it. The dashboard only reads: it never posts, likes, follows, comments or sends anything.
                </span>
              </div>
            </div>
          </Panel>
        </div>

        <div className="num-stack">
          <Panel title="Export for Claude" flush>
            <div className="rows">
              <div className="set-row set-row-stack">
                <span className="set-v">
                  Your summary with the maths, your strategy files and the latest snapshot. Drop it into your own Claude with the instagram-audit
                  skill for a full audit.
                </span>
              </div>
              <div className="set-row">
                <span className="set-k">Download</span>
                <div className="btn-row">
                  <a className="btn btn-sm" href="/api/export?format=md" download>
                    One markdown file
                  </a>
                  <a className="btn btn-sm btn-line" href="/api/export?format=zip" download>
                    Zip of files
                  </a>
                </div>
              </div>
              {!latest && (
                <div className="set-row">
                  <span className="hint">Pull once first; the export needs a snapshot.</span>
                </div>
              )}
            </div>
          </Panel>

          <Panel title="AI features" flush>
            <div className="rows">
              <div className="set-row">
                <span className="set-k">Status</span>
                <span className={apiKey ? "badge badge-good" : "badge"}>{apiKey ? "On" : "Off"}</span>
              </div>
              <div className="set-row set-row-stack">
                <span className="set-v">
                  {apiKey
                    ? `With your own Anthropic key (${model}).`
                    : "The buttons inside the dashboard need an Anthropic API key (ANTHROPIC_API_KEY in Vercel). Without one, each tool gives you a prompt to paste, or use Connect your Claude above and ask Claude directly."}
                </span>
              </div>
            </div>
          </Panel>

          <Panel title="Session" flush>
            <div className="rows">
              <div className="set-row">
                <span className="set-k">This device</span>
                <LogoutButton />
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
