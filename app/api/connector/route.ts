// "New key" for the Claude connector: replaces the key, so every Claude that had the old one is disconnected.
import type { NextRequest } from "next/server";
import { newConnectorKey } from "@/lib/connector";
import { denied, ok } from "@/lib/guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const no = denied(req);
  if (no) return no;
  return ok({ key: await newConnectorKey() });
}
