"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { postJson } from "../api";
import { IconChevron } from "./icons";

export default function PostNotes({ id, length_s, pillar, style_fit }: { id: string; length_s?: number; pillar?: string; style_fit?: number }) {
  const router = useRouter();
  const panel = useId();
  const [open, setOpen] = useState(false);
  const [len, setLen] = useState(length_s ? String(length_s) : "");
  const [pil, setPil] = useState(pillar ?? "");
  const [fit, setFit] = useState(style_fit ? String(style_fit) : "");
  const [state, setState] = useState<"idle" | "busy" | "saved" | string>("idle");

  const summary = [length_s ? `${length_s} s` : "", pillar ?? "", style_fit ? `fit ${style_fit}/5` : ""].filter(Boolean).join(" · ");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    try {
      await postJson("/api/notes", { id, length_s: Number(len) || undefined, pillar: pil, style_fit: Number(fit) || undefined });
      setState("saved");
      router.refresh();
    } catch (err) {
      setState((err as Error).message);
    }
  }

  return (
    <div className="notes">
      <button type="button" className="notes-toggle" aria-expanded={open} aria-controls={panel} onClick={() => setOpen((o) => !o)}>
        <span style={{ minWidth: 0, display: "flex", gap: 8, alignItems: "baseline" }}>
          {summary ? "Your notes" : "Add notes"}
          {summary && <span className="notes-summary">{summary}</span>}
        </span>
        <IconChevron />
      </button>
      {open && (
        <form id={panel} className="inline-form" onSubmit={save}>
          <label>
            Length (seconds)
            <input inputMode="numeric" value={len} onChange={(e) => setLen(e.target.value.replace(/[^\d]/g, ""))} placeholder="32" />
          </label>
          <label>
            Pillar
            <input value={pil} onChange={(e) => setPil(e.target.value)} placeholder="e.g. quick dinners" maxLength={60} />
          </label>
          <div className="field-sm span-2" role="group" aria-label="Style fit, 1 to 5">
            Style fit
            <div className="segmented">
              {["1", "2", "3", "4", "5"].map((n) => (
                <button key={n} type="button" aria-pressed={fit === n} onClick={() => setFit(fit === n ? "" : n)}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div className="inline-form-actions">
            <button className="btn btn-sm" disabled={state === "busy"}>
              {state === "busy" ? "Saving..." : "Save notes"}
            </button>
            {state === "saved" && (
              <span className="hint" aria-live="polite">
                Saved
              </span>
            )}
          </div>
          {state !== "idle" && state !== "busy" && state !== "saved" && (
            <p className="error span-2" role="alert">
              {state}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
