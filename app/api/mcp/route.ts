// The dashboard as a connector for the member's own Claude (claude.ai, the Claude apps or Claude Code).
// A small stateless MCP server over Streamable HTTP: every POST is one JSON-RPC message (or a batch)
// and gets a plain JSON answer, no session and no event stream, which suits a serverless function.
// The model runs in the member's Claude on their own plan; this only serves their data and saves
// results back. Auth is the connector key from Settings, sent as "Authorization: Bearer <key>".
import { type NextRequest, NextResponse } from "next/server";
import { connectorAllowed } from "@/lib/connector";
import { callTool, TOOLS } from "@/lib/mcp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const INSTRUCTIONS = `This is the member's own Instapreneur dashboard: their Instagram numbers, strategy files, research log and the Instapreneur curriculum.
Start with get_overview for how the account is doing and get_strategy before writing anything in their voice.
For hooks, captions, stories, voice, strategy, niche or a post check, call get_writing_brief with the job and follow it.
Never promise followers, views or income. Never suggest automating likes, follows, comments or DMs, and never suggest reposting other people's content. Save files only after the member says yes.`;

type Rpc = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };

const result = (id: Rpc["id"], body: unknown) => ({ jsonrpc: "2.0", id: id ?? null, result: body });
const error = (id: Rpc["id"], code: number, message: string) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

async function handle(msg: Rpc) {
  const { id, method, params = {} } = msg;
  switch (method) {
    case "initialize": {
      const asked = typeof params.protocolVersion === "string" ? params.protocolVersion : "";
      return result(id, {
        protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[1],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "instapreneur", title: "Instapreneur", version: "1.0.0" },
        instructions: INSTRUCTIONS,
      });
    }
    case "ping":
      return result(id, {});
    case "tools/list":
      return result(id, { tools: TOOLS.map(({ run: _run, ...t }) => t) });
    case "tools/call":
      return result(id, await callTool(String(params.name ?? ""), (params.arguments as Record<string, unknown>) ?? {}));
    default:
      return error(id, -32601, `Method not found: ${method}`);
  }
}

export async function POST(req: NextRequest) {
  if (!(await connectorAllowed(req.headers.get("authorization")))) {
    return NextResponse.json(error(null, -32001, "Add the connector key from your dashboard Settings as the Authorization header."), {
      status: 401,
      headers: { "WWW-Authenticate": 'Bearer realm="instapreneur"', "Cache-Control": "no-store" },
    });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(error(null, -32700, "Parse error"), { status: 400 });
  }
  const batch = Array.isArray(body);
  const msgs = (batch ? body : [body]) as Rpc[];
  // Notifications (no id) and client responses need no answer.
  const requests = msgs.filter((m) => m && typeof m.method === "string" && m.id !== undefined && m.id !== null);
  if (requests.length === 0) return new NextResponse(null, { status: 202 });
  const answers = await Promise.all(requests.map(handle));
  return NextResponse.json(batch ? answers : answers[0], { headers: { "Cache-Control": "no-store" } });
}

// No server-to-client stream and no sessions in this server.
export function GET() {
  return new NextResponse(null, { status: 405, headers: { Allow: "POST" } });
}

export function DELETE() {
  return new NextResponse(null, { status: 405, headers: { Allow: "POST" } });
}
