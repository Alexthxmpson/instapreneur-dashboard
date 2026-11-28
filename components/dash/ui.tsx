// Small server-safe building blocks for the numbers pages.
import Link from "next/link";
import { fmt } from "@/lib/kpis";
import type { Check } from "@/lib/vrsa";
import { IconAlert, IconPlug } from "./icons";

export type Tone = "good" | "mid" | "low" | "neutral";

/** Week-on-week change, compared only with the member's own earlier snapshot. */
export function Delta({ now, before, unit = "", digits = 0, higherIsBetter = true, label = "vs last week" }: {
  now: number | null;
  before: number | null | undefined;
  unit?: string;
  digits?: number;
  higherIsBetter?: boolean;
  label?: string;
}) {
  if (now === null || before === null || before === undefined) return null;
  const d = now - before;
  const flat = Math.abs(d) < (digits ? 0.05 : 0.5);
  const good = flat ? null : (d > 0) === higherIsBetter;
  const cls = good === null ? "delta" : good ? "delta delta-up" : "delta delta-down";
  return (
    <span className={cls}>
      {flat ? "same as last week" : `${d > 0 ? "+" : "-"}${fmt(Math.abs(d), digits)}${unit} ${label}`} ({fmt(before, digits)}
      {unit.replace(" pts", "%")})
    </span>
  );
}

export function Kpi({ label, value, maths, help, children }: { label: string; value: string; maths?: string; help?: string; children?: React.ReactNode }) {
  return (
    <div className="kpi">
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      {maths && <span className="maths">{maths}</span>}
      {children}
      {help && <p className="kpi-help">{help}</p>}
    </div>
  );
}

/** Apple Fitness style ring: share is 0 to 1. */
export function Ring({ share, tone }: { share: number | null; tone: Tone }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const s = share === null ? 0 : Math.max(0, Math.min(1, share));
  return (
    <svg className={`ring ring-${tone}`} viewBox="0 0 84 84" aria-hidden="true">
      <circle className="ring-track" cx="42" cy="42" r={r} fill="none" strokeWidth="9" />
      {s > 0 && (
        <circle
          className="ring-fill"
          cx="42"
          cy="42"
          r={r}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${Math.max(s * c, 0.5)} ${c}`}
          transform="rotate(-90 42 42)"
        />
      )}
    </svg>
  );
}

const TONE_WORD: Record<Tone, string> = { good: "Healthy", mid: "Room to grow", low: "Needs work", neutral: "Not enough data" };

export function RingTile({ label, value, unit, share, tone, maths, children }: {
  label: string;
  value: string;
  unit?: string;
  share: number | null;
  tone: Tone;
  maths?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="ring-tile">
      <div className="ring-tile-top">
        <div className="kpi-label">{label}</div>
        <Ring share={share} tone={tone} />
      </div>
      <div style={{ minWidth: 0 }}>
        <div className="ring-value">
          {value}
          {unit && <small> {unit}</small>}
        </div>
        <span className={`tone tone-${tone}`}>{TONE_WORD[tone]}</span>
        {maths && <span className="maths">{maths}</span>}
        {children}
      </div>
    </div>
  );
}

export function Banner({ tone = "low", title, children }: { tone?: "low" | "mid"; title: string; children: React.ReactNode }) {
  return (
    <div className={`banner banner-${tone}`} role="note">
      <span className="banner-icon">
        <IconAlert />
      </span>
      <div style={{ minWidth: 0 }}>
        <p className="banner-title">{title}</p>
        {children}
      </div>
    </div>
  );
}

export function pctText(p: number | null, digits = 1): string {
  return p === null ? "n/a" : `${p.toFixed(digits)}%`;
}

export function Sparkline({ values, label }: { values: (number | null)[]; label: string }) {
  const pts = values.map((v, i) => [i, v] as const).filter((p): p is readonly [number, number] => p[1] !== null);
  if (pts.length < 2) return null;
  const ys = pts.map((p) => p[1]);
  const min = Math.min(...ys);
  const max = Math.max(...ys);
  const w = 200;
  const h = 48;
  const x = (i: number) => (i / (values.length - 1)) * (w - 4) + 2;
  const y = (v: number) => (max === min ? h / 2 : h - 4 - ((v - min) / (max - min)) * (h - 8));
  const d = pts.map(([i, v], n) => `${n ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label={label}>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function Checks({ checks }: { checks: [string, Check][] }) {
  return (
    <span className="checks">
      {checks.map(([k, c]) => (
        <span key={k} className={`check ${c.pass === true ? "check-yes" : c.pass === false ? "check-no" : ""}`} title={`${c.label}: ${c.maths}`}>
          {k}
          <span className="sr-only">
            {c.label} {c.pass === true ? "passes" : c.pass === false ? "does not pass" : "unknown"}: {c.maths}
          </span>
        </span>
      ))}
    </span>
  );
}

export function NoData() {
  return (
    <div className="card empty stack-sm">
      <span className="empty-icon">
        <IconPlug />
      </span>
      <h2>No numbers yet</h2>
      <p>Connect your Instagram once and the dashboard pulls your numbers every day.</p>
      <Link className="btn btn-sm" href="/setup">
        Set up the dashboard
      </Link>
    </div>
  );
}

/** Page title in the display face. `kicker` is the small mono label above it; `title` may hold one <em> word. */
export function PageHead({ title, lead, pulled, kicker }: { title: React.ReactNode; lead?: string; pulled?: string; kicker?: string }) {
  return (
    <div className="page-head">
      <div>
        {kicker && <span className="label-mono">{kicker}</span>}
        <h1>{title}</h1>
        {lead && <p className="lead">{lead}</p>}
      </div>
      {pulled && <span className="badge">Last pulled {pulled}</span>}
    </div>
  );
}

export function formatOf(m: { media_type: string; media_product_type?: string }): string {
  return m.media_product_type === "REELS" ? "Reel" : m.media_type === "CAROUSEL_ALBUM" ? "Carousel" : m.media_type === "VIDEO" ? "Video" : "Photo";
}

/** A white panel with an optional head row. The basic block of every page: one surface, hairline inside. */
export function Panel({ title, note, action, flush, className, children }: {
  title?: React.ReactNode;
  note?: React.ReactNode;
  action?: React.ReactNode;
  flush?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`panel${className ? ` ${className}` : ""}`}>
      {(title || action) && (
        <div className="panel-head">
          <div style={{ minWidth: 0 }}>
            {title && <h2 className="panel-title">{title}</h2>}
            {note && <p className="panel-note">{note}</p>}
          </div>
          {action && <div className="panel-action">{action}</div>}
        </div>
      )}
      <div className={flush ? "panel-flush" : "panel-body"}>{children}</div>
    </section>
  );
}

/** One number in a strip of numbers: label, value, state and its maths. `share` adds a small ring. */
export function StatCell({ label, value, unit, tone, share, maths, children }: {
  label: string;
  value: string;
  unit?: string;
  tone?: Tone;
  share?: number | null;
  maths?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="cell">
      <div className="cell-top">
        <span className="cell-label">{label}</span>
        {share !== undefined && tone && <Ring share={share} tone={tone} />}
      </div>
      <div className="cell-value">
        {value}
        {unit && <small> {unit}</small>}
      </div>
      {(tone || children) && (
        <div className="cell-foot">
          {tone && <span className={`tone tone-${tone}`}>{TONE_WORD[tone]}</span>}
          {children}
        </div>
      )}
      {maths && <p className="cell-maths">{maths}</p>}
    </div>
  );
}
