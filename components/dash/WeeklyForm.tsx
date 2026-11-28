"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { postJson } from "../api";

export default function WeeklyForm({ suggestedChange, top, baseline }: { suggestedChange: string; top: string[]; baseline: number | null }) {
  const router = useRouter();
  const [change, setChange] = useState(suggestedChange);
  const [test, setTest] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await postJson("/api/weekly", { change, test, note, top, baseline });
      setMsg({ ok: true, text: "Saved to your weekly log." });
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    }
    setBusy(false);
  }

  return (
    <form className="card stack-sm" onSubmit={save}>
      <label className="field">
        <span className="label">One change for next week</span>
        <textarea rows={2} value={change} onChange={(e) => setChange(e.target.value)} />
        <span className="hint">Filled in from your weakest link. Change it if you know better.</span>
      </label>
      <label className="field">
        <span className="label">One test</span>
        <textarea rows={2} value={test} onChange={(e) => setTest(e.target.value)} placeholder="e.g. two Reels that open on the result instead of the intro" />
        <span className="hint">Change one thing at a time, so you know what made the difference.</span>
      </label>
      <label className="field">
        <span className="label">
          Note <span className="optional">optional</span>
        </span>
        <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      {msg && (
        <p className={msg.ok ? "ok" : "error"} role="status">
          {msg.text}
        </p>
      )}
      <button className="btn btn-sm" disabled={busy}>
        Save this week
      </button>
    </form>
  );
}
