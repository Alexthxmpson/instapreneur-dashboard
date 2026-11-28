"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { postJson } from "../api";

const EMPTY = { url: "", account: "", account_followers: "", views: "", likes: "", posted: "", style_fit: "", e_type: "", topic: "", notes: "" };

export function ResearchForm() {
  const router = useRouter();
  const [f, setF] = useState(EMPTY);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await postJson("/api/vrsa", { action: "add", post: f });
      setF(EMPTY);
      setMsg({ ok: true, text: "Added." });
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    }
    setBusy(false);
  }

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setMsg(null);
    try {
      const text = await file.text();
      const r = await postJson<{ added: number }>("/api/vrsa", { action: "csv", text });
      setMsg({ ok: true, text: `Added ${r.added} posts from the file.` });
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    }
    e.target.value = "";
    setBusy(false);
  }

  return (
    <form className="card stack-sm" onSubmit={add}>
      <div className="row-2">
        <label className="field">
          <span className="label">Topic</span>
          <input value={f.topic} onChange={set("topic")} placeholder="What the post is about" required />
        </label>
        <label className="field">
          <span className="label">
            Link <span className="optional">optional</span>
          </span>
          <input type="url" value={f.url} onChange={set("url")} placeholder="https://www.instagram.com/reel/..." />
        </label>
        <label className="field">
          <span className="label">Account</span>
          <input value={f.account} onChange={set("account")} placeholder="@handle" />
        </label>
        <label className="field">
          <span className="label">Account followers</span>
          <input inputMode="numeric" value={f.account_followers} onChange={set("account_followers")} placeholder="18000" />
        </label>
        <label className="field">
          <span className="label">Views</span>
          <input inputMode="numeric" value={f.views} onChange={set("views")} placeholder="240000" />
        </label>
        <label className="field">
          <span className="label">Likes</span>
          <input inputMode="numeric" value={f.likes} onChange={set("likes")} placeholder="26000" />
        </label>
        <label className="field">
          <span className="label">Went up on</span>
          <input type="date" value={f.posted} onChange={set("posted")} />
        </label>
        <label className="field">
          <span className="label">Style fit (1 to 5)</span>
          <select value={f.style_fit} onChange={set("style_fit")}>
            <option value="">not sure</option>
            <option value="5">5: looks like my page</option>
            <option value="4">4</option>
            <option value="3">3</option>
            <option value="2">2</option>
            <option value="1">1: would be weird on my page</option>
          </select>
        </label>
        <label className="field">
          <span className="label">Main E</span>
          <select value={f.e_type} onChange={set("e_type")}>
            <option value="">not set</option>
            <option value="educational">Educational</option>
            <option value="entertaining">Entertaining</option>
            <option value="emotional">Emotional</option>
          </select>
        </label>
        <label className="field">
          <span className="label">
            Notes <span className="optional">optional</span>
          </span>
          <input value={f.notes} onChange={set("notes")} placeholder="What made it work?" />
        </label>
      </div>
      {msg && (
        <p className={msg.ok ? "ok" : "error"} role="status">
          {msg.text}
        </p>
      )}
      <div className="btn-row">
        <button className="btn btn-sm" disabled={busy}>
          Add to research log
        </button>
        <label className="btn btn-sm btn-line" style={{ cursor: "pointer" }}>
          Upload CSV
          <input type="file" accept=".csv,text/csv" onChange={upload} className="sr-only" />
        </label>
      </div>
      <p className="hint">CSV columns: url,account,account_followers,views,likes,posted,style_fit,e_type,topic,notes</p>
    </form>
  );
}

export function DeleteResearch({ id }: { id: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className="link-btn"
      style={{ padding: 4 }}
      onClick={async () => {
        await postJson("/api/vrsa", { action: "delete", id }).catch(() => null);
        router.refresh();
      }}
    >
      Remove
    </button>
  );
}
