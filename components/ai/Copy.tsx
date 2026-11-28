"use client";

import { useState } from "react";
import s from "./ui.module.css";

/** Copies text to the clipboard; says "Copied" for a moment. */
export function CopyButton({ text, label = "Copy", quiet = true }: { text: string; label?: string; quiet?: boolean }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1600);
    } catch {
      setDone(false);
    }
  }
  return (
    <button type="button" className={quiet ? s.btnQuiet : s.btn} onClick={copy}>
      {done ? "Copied" : label}
    </button>
  );
}

/** Saves text as a file in the browser. */
export function downloadText(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
