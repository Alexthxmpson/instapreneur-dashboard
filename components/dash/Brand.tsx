// Brand marks. The Ainable tile and wordmark are the approved SVGs from the brand kit
// (projects/ai-consulting/brand/ainable), redrawn in currentColor so they follow the theme.
// Never retype "ainable" in a font. "Instapreneur" is the product name, set in the display face.
import { useId } from "react";

export function AinableTile({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <mask id={`ai-tile-${id}`}>
          <rect width="64" height="64" fill="#fff" />
          <g transform="translate(32 33) scale(0.8) translate(-32 -32)">
            <circle cx="32" cy="39" r="15" fill="none" stroke="#000" strokeWidth="7.5" />
            <path d="M47 24V54" fill="none" stroke="#000" strokeWidth="7.5" strokeLinecap="round" />
            <circle cx="47" cy="11.5" r="5.5" fill="#000" />
          </g>
        </mask>
      </defs>
      <rect width="64" height="64" rx="15" fill="currentColor" mask={`url(#ai-tile-${id})`} />
    </svg>
  );
}

export function AinableWordmark({ className }: { className?: string }) {
  const s = { stroke: "currentColor", strokeWidth: 7, fill: "none", strokeLinecap: "round" as const };
  return (
    <svg className={className} viewBox="-4 32 277 72" role="img" aria-label="Ainable">
      <circle cx="20" cy="80" r="16.5" {...s} />
      <path d="M36.5 63.5V100" {...s} />
      <path d="M53.5 63.5V100" {...s} />
      <path d="M69.5 63.5V100M69.5 100V80a16.5 16.5 0 0 1 33 0v20" {...s} strokeLinejoin="round" />
      <circle cx="135" cy="80" r="16.5" {...s} />
      <path d="M151.5 63.5V100" {...s} />
      <path d="M167.5 38V100" {...s} />
      <circle cx="184" cy="80" r="16.5" {...s} />
      <path d="M216.5 38V100" {...s} />
      <path d="M232.5 80H265.5A16.5 16.5 0 1 0 261.64 90.61" {...s} />
      <circle cx="53.5" cy="45" r="5.5" fill="currentColor" />
    </svg>
  );
}

/** Instapreneur, with "by ainable" underneath. size "lg" is the login screen. */
export function Lockup({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <span className={`lockup lockup-${size}`}>
      <AinableTile className="lockup-tile" />
      <span className="lockup-text">
        <span className="lockup-name">Instapreneur</span>
        <span className="lockup-by">
          by <AinableWordmark className="lockup-wordmark" />
        </span>
      </span>
    </span>
  );
}
