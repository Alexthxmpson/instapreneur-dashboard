// Client side: POST to an AI route. The answer is either a result or, without a
// key, the prompt to copy.
export type AiAnswer<T> = { kind: "result"; result: T; remaining: number } | { kind: "prompt"; prompt: string };

export async function send<T = unknown>(url: string, body: unknown, method = "POST"): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new Error("No connection. Check your internet and try again.");
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data as T;
}

export async function askAi<T>(url: string, body: unknown): Promise<AiAnswer<T>> {
  const data = await send<{ result?: T; remaining?: number; prompt?: string }>(url, body);
  if (typeof data.prompt === "string") return { kind: "prompt", prompt: data.prompt };
  return { kind: "result", result: data.result as T, remaining: data.remaining ?? 0 };
}
