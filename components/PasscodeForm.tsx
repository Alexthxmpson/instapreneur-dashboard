"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { postJson } from "./api";

export default function PasscodeForm() {
  const router = useRouter();
  const [passcode, setPasscode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await postJson("/api/login", { passcode });
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form className="card stack-sm" onSubmit={submit}>
      <label className="field">
        <span className="label">Member passcode</span>
        <input
          type="password"
          autoComplete="current-password"
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
          required
        />
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="btn" disabled={busy || !passcode.trim()}>
        {busy ? "Checking..." : "Open the tools"}
      </button>
    </form>
  );
}
