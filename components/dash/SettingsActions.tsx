"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { postJson } from "../api";

export default function SettingsActions({ canRefresh, hasToken }: { canRefresh: boolean; hasToken: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function run(kind: "refresh" | "pull") {
    setBusy(kind);
    setMsg(null);
    try {
      if (kind === "refresh") {
        const r = await postJson<{ note: string }>("/api/token", { action: "refresh" });
        setMsg({ ok: true, text: r.note });
      } else {
        const r = await postJson<{ date: string; posts: number; username: string; tokenNote?: string }>("/api/pull", {});
        setMsg({ ok: true, text: r.tokenNote ?? `Pulled ${r.posts} posts for @${r.username} (${r.date}).` });
      }
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    }
    setBusy("");
  }

  return (
    <div className="stack-sm">
      <div className="btn-row">
        <button type="button" className="btn btn-sm" onClick={() => run("pull")} disabled={!!busy || !hasToken}>
          {busy === "pull" ? "Pulling... (up to a minute)" : "Pull now"}
        </button>
        {canRefresh && (
          <button type="button" className="btn btn-sm btn-line" onClick={() => run("refresh")} disabled={!!busy}>
            {busy === "refresh" ? "Refreshing..." : "Refresh token now"}
          </button>
        )}
      </div>
      {msg && (
        <p className={msg.ok ? "ok" : "error"} role="status">
          {msg.text}
        </p>
      )}
    </div>
  );
}
