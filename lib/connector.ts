// The key a member's own Claude uses to reach this dashboard as a connector (/api/mcp).
// Made on first use and kept in the store (connector.json, never in the shared cache), so a
// member who deployed with the Vercel button needs no extra env var. "New key" replaces it,
// which disconnects every Claude that had the old one. Server only.
import "server-only";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { readJSON, writeJSON } from "./store";

type ConnectorRecord = { key: string; createdAt: string };
const KEY = "connector.json";

export async function connectorKey(): Promise<string> {
  const rec = await readJSON<ConnectorRecord>(KEY);
  if (rec?.key) return rec.key;
  return newConnectorKey();
}

export async function newConnectorKey(): Promise<string> {
  const key = `ipk_${randomBytes(24).toString("base64url")}`;
  await writeJSON(KEY, { key, createdAt: new Date().toISOString() } satisfies ConnectorRecord);
  return key;
}

/** True when the request carries the current key as "Authorization: Bearer <key>". */
export async function connectorAllowed(authorization: string | null): Promise<boolean> {
  const sent = authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!sent) return false;
  const rec = await readJSON<ConnectorRecord>(KEY);
  if (!rec?.key) return false;
  const a = Buffer.from(sent);
  const b = Buffer.from(rec.key);
  return a.length === b.length && timingSafeEqual(a, b);
}
