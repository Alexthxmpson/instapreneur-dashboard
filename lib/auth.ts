import { createHash, timingSafeEqual } from "node:crypto";
import { config } from "./config";

export const COOKIE_NAME = "ia_member";
export const COOKIE_MAX_AGE = 60 * 60 * 24 * 90; // 90 days

// The cookie holds a hash of the passcode, never the passcode itself.
// Changing MEMBER_PASSCODE logs every member out.
function tokenFor(passcode: string): string {
  return createHash("sha256").update(`instapreneur-tools:v1:${passcode}`).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** Without a passcode the gate is open only in mock mode (local UI testing). */
export function gateConfigured(): boolean {
  const { passcode, mock } = config();
  return passcode.length > 0 || mock;
}

export function checkPasscode(input: string): boolean {
  const { passcode } = config();
  if (!passcode) return false;
  return safeEqual(tokenFor(input.trim()), tokenFor(passcode));
}

export function cookieValue(): string {
  return tokenFor(config().passcode);
}

export function isAuthed(cookie: string | undefined): boolean {
  const { passcode, mock } = config();
  if (!passcode) return mock;
  return typeof cookie === "string" && safeEqual(cookie, tokenFor(passcode));
}
