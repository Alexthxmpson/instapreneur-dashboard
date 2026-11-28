import s from "./ui.module.css";

/** The space where a tool's answer will appear: a quiet icon and one line, or the waiting state. */
export function ToolEmpty({ icon, title, line, busy, busyLine }: { icon: React.ReactNode; title: string; line: string; busy?: boolean; busyLine?: string }) {
  return (
    <div className={`${s.empty}${busy ? ` ${s.busy}` : ""}`} aria-live="polite">
      <span className={s.emptyIcon}>{icon}</span>
      <span>
        <strong>{busy ? "Working on it" : title}</strong>
        {busy ? busyLine ?? "This takes about 15 seconds." : line}
      </span>
    </div>
  );
}
