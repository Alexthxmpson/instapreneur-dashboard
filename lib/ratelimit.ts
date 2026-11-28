// In-memory per-IP daily counter. Good enough for v1 on one server.
// On serverless hosts each warm instance keeps its own map, so the real cap can
// be a little higher than DAILY_CAP. Swap for a shared store (Redis/KV) in v2.

type Bucket = { day: string; count: number };
const buckets = new Map<string, Bucket>();

function today(): string {
  return new Date().toISOString().slice(0, 10); // UTC day
}

export function clientIp(headers: Headers): string {
  const fwd = headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return headers.get("x-real-ip")?.trim() || "unknown";
}

/** Counts one use. Returns whether it was allowed and how many are left today. */
export function takeToken(key: string, cap: number): { ok: boolean; remaining: number } {
  const day = today();
  const b = buckets.get(key);
  const bucket = b && b.day === day ? b : { day, count: 0 };
  if (bucket.count >= cap) {
    buckets.set(key, bucket);
    return { ok: false, remaining: 0 };
  }
  bucket.count += 1;
  buckets.set(key, bucket);
  if (buckets.size > 10_000) prune(day);
  return { ok: true, remaining: cap - bucket.count };
}

/** Gives a use back, for runs that failed on our side. */
export function refundToken(key: string): void {
  const b = buckets.get(key);
  if (b && b.day === today() && b.count > 0) b.count -= 1;
}

function prune(day: string) {
  for (const [k, v] of buckets) if (v.day !== day) buckets.delete(k);
}
