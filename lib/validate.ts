// Tiny shape checks for model output and form input. Throw on anything off.

export function obj(v: unknown, field: string): Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error(`${field}: expected object`);
  return v as Record<string, unknown>;
}

export function str(v: unknown, field: string): string {
  if (typeof v !== "string" || v.trim().length === 0) throw new Error(`${field}: expected text`);
  return v.trim();
}

export function num(v: unknown, field: string): number {
  if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`${field}: expected number`);
  return v;
}

/** Array with at least `n` items, trimmed to exactly `n`. */
export function list(v: unknown, n: number, field: string): unknown[] {
  if (!Array.isArray(v) || v.length < n) throw new Error(`${field}: expected ${n} items`);
  return v.slice(0, n);
}

export function oneOf<T extends string>(v: unknown, options: readonly T[], field: string): T {
  if (typeof v !== "string" || !options.includes(v as T)) throw new Error(`${field}: expected one of ${options.join(", ")}`);
  return v as T;
}

/** Form field: optional text, trimmed and capped. Throws a member-facing message when too long. */
export function field(v: unknown, label: string, max: number, required = false): string {
  const s = typeof v === "string" ? v.trim() : "";
  if (required && !s) throw new InputError(`Please fill in: ${label}.`);
  if (s.length > max) throw new InputError(`${label} is too long (max ${max} characters).`);
  return s;
}

export class InputError extends Error {}

/** Rubric points: a whole number 0, 1 or 2. */
export function points(v: unknown, field: string): 0 | 1 | 2 {
  if (v !== 0 && v !== 1 && v !== 2) throw new Error(`${field}: expected 0, 1 or 2`);
  return v;
}

export function bool(v: unknown, field: string): boolean {
  if (typeof v !== "boolean") throw new Error(`${field}: expected true or false`);
  return v;
}
