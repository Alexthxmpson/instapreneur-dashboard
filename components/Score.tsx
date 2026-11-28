import type { Points } from "@/lib/rubrics";

export function tone(total: number): "good" | "mid" | "low" {
  if (total >= 8) return "good";
  if (total >= 5) return "mid";
  return "low";
}

/** Total out of 10 as a bar. Banded colours follow lesson 2.1; niches have no bands, so they pass `neutral`. */
export function TotalBar({ total, label, neutral }: { total: number; label: string; neutral?: boolean }) {
  return (
    <div
      className={`bar bar-${neutral ? "neutral" : tone(total)}`}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={10}
      aria-valuenow={total}
    >
      <span style={{ width: `${total * 10}%` }} />
    </div>
  );
}

/** Two pips for a 0 to 2 answer. */
export function Pips({ points }: { points: Points }) {
  return (
    <span className={`pips pips-${points}`} aria-label={`${points} of 2 points`}>
      <span />
      <span />
    </span>
  );
}

/** One rubric line: label, the lesson's answer for that score, and the points. */
export function RubricRow({
  label,
  answer,
  points,
  note,
  flag,
}: {
  label: string;
  answer: string;
  points: Points;
  note?: string;
  flag?: string;
}) {
  return (
    <li className="rubric-row">
      <div className="rubric-head">
        <span className="rubric-label">
          {label}
          {flag && <span className="flag">{flag}</span>}
        </span>
        <span className="rubric-score">
          <span className="rubric-answer">{answer}</span>
          <Pips points={points} />
          <strong>{points}</strong>
        </span>
      </div>
      {note && <p className="muted">{note}</p>}
    </li>
  );
}
