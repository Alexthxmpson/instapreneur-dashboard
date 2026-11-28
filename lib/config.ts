// Server-only settings read from the environment on each call, so a changed
// env var on the host takes effect on the next cold start without a rebuild.

export function config() {
  const cap = Number.parseInt(process.env.DAILY_CAP ?? "", 10);
  return {
    apiKey: process.env.ANTHROPIC_API_KEY ?? "", // the member's own key; AI features are off without it
    model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
    passcode: process.env.DASHBOARD_PASSWORD || process.env.MEMBER_PASSCODE || "",
    dailyCap: Number.isFinite(cap) && cap > 0 ? cap : 20,
    mock: process.env.MOCK_LLM === "1" || process.env.MOCK_LLM === "true",
  };
}
