"use client";

// Settings: the address and key a member pastes into their own Claude to add this dashboard as a connector.
import { useState } from "react";
import { postJson } from "../api";
import CopyButton from "./CopyButton";

export default function ConnectClaude({ url, initialKey }: { url: string; initialKey: string }) {
  const [key, setKey] = useState(initialKey);
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const header = `Bearer ${key}`;
  const code = `claude mcp add --transport http instapreneur ${url} --header "Authorization: ${header}"`;

  async function rotate() {
    setBusy(true);
    setErr("");
    try {
      const r = await postJson<{ key: string }>("/api/connector", {});
      setKey(r.key);
      setShown(true);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rows">
      <div className="set-row set-row-stack">
        <span className="set-v">
          Add your dashboard to your own Claude once. Then ask Claude things like &quot;how is my account doing?&quot; or &quot;write hooks for my next Reel&quot;: it reads your numbers and files from here
          and writes on your own Claude plan. No API key needed.
        </span>
      </div>
      <div className="set-row">
        <span className="set-k">Server URL</span>
        <span className="set-copy">
          <span className="mono set-secret">{url}</span>
          <CopyButton text={url} label="Copy" />
        </span>
      </div>
      <div className="set-row">
        <span className="set-k">Header</span>
        <span className="set-copy">
          <span className="mono set-secret">Authorization: {shown ? header : "Bearer ipk_••••••••"}</span>
          <button type="button" className="btn btn-sm btn-line" onClick={() => setShown((s) => !s)}>
            {shown ? "Hide" : "Show"}
          </button>
          <CopyButton text={header} label="Copy" />
        </span>
      </div>
      <div className="set-row set-row-stack">
        <ol className="set-steps">
          <li>In Claude (claude.ai or the app): Settings, Connectors, Add custom connector.</li>
          <li>Name it Instapreneur and paste the server URL.</li>
          <li>Under advanced settings, add a request header: name Authorization, value the header above (Bearer and the key).</li>
          <li>In a new chat, switch Instapreneur on in the tools menu and ask &quot;How is my account doing?&quot;</li>
        </ol>
      </div>
      <details className="set-row set-row-stack set-more">
        <summary>Claude Code instead</summary>
        <p className="hint">Run this once in your terminal:</p>
        <pre className="set-code">{shown ? code : code.replace(key, "ipk_••••••••")}</pre>
        <CopyButton text={code} label="Copy command" />
      </details>
      <div className="set-row">
        <span className="set-k">New key</span>
        <button type="button" className="btn btn-sm btn-line" onClick={rotate} disabled={busy}>
          {busy ? "Making..." : "Make a new key"}
        </button>
      </div>
      {err && <p className="error set-row">{err}</p>}
      <div className="set-row set-row-stack">
        <span className="hint">The key opens your numbers and strategy to whoever has it. A new key disconnects every Claude that had the old one.</span>
      </div>
    </div>
  );
}
