export type ToolResponse<T> = { result: T; remaining: number };

/** POSTs JSON and returns the parsed body, or throws with the server's member-facing message. */
export async function postJson<T>(url: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("No connection. Check your internet and try again.");
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    if (res.status === 401 && url !== "/api/login") window.location.href = "/";
    throw new Error(data.error || "Something went wrong. Please try again.");
  }
  return data as T;
}
