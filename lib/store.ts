// One small key-value store for everything the dashboard keeps: the Instagram
// token, daily snapshots, onboarding answers, strategy files, VRSA research.
// On Vercel it uses a private Blob store (BLOB_READ_WRITE_TOKEN is set when the
// member connects one). Locally, without that token, it writes to ./.data/.
// Server only. Keys look like paths: "snapshots/2026-11-27.json".
//
// Speed: every Blob call is a network round trip, so reads go through two caches.
// React cache() dedupes the same read within one render, and unstable_cache keeps the
// result in the Next data cache across requests (shared by every function instance on
// Vercel). Each read is tagged "store:<key>", each listing "store:list:<folder>". Every
// write and remove expires the key's tag and its folder's listing tag at once
// (expire: 0), so the next read after a pull or a save is always fresh. token.json holds
// a secret and is never put in the shared cache, and neither is connector.json (the Claude connector key).
import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { del, get, list, put } from "@vercel/blob";
import { revalidateTag, unstable_cache } from "next/cache";
import { cache } from "react";

const LOCAL_DIR = path.join(process.cwd(), ".data");
const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const PREFIX = "dashboard/";

// A safety net only: writes expire their tags straight away.
const TTL_S = 3600;
const UNCACHED = new Set(["token.json", "connector.json"]);

function localPath(key: string): string {
  const clean = key.replace(/\.\.+/g, "").replace(/^\/+/, "");
  return path.join(LOCAL_DIR, clean);
}

const folderOf = (key: string) => key.slice(0, key.lastIndexOf("/") + 1);
export const keyTag = (key: string) => `store:${key}`;
export const listTag = (prefix: string) => `store:list:${folderOf(prefix)}`;

/** Expire the cached copy of `key` and of its folder listing. Call after any change to it. */
export function invalidate(key: string): void {
  if (UNCACHED.has(key)) return;
  try {
    revalidateTag(keyTag(key), { expire: 0 });
    revalidateTag(listTag(key), { expire: 0 });
  } catch {
    // Outside a request (a script): there is no cache to expire.
  }
}

export const readText = cache(async (key: string): Promise<string | null> => {
  if (UNCACHED.has(key)) return readTextRaw(key);
  return unstable_cache(() => readTextRaw(key), ["store-read", key], { tags: [keyTag(key)], revalidate: TTL_S })();
});

async function readTextRaw(key: string): Promise<string | null> {
  if (useBlob()) {
    const res = await get(PREFIX + key, { access: "private", useCache: false });
    if (!res) return null;
    return await new Response(res.stream).text();
  }
  try {
    return await fs.readFile(localPath(key), "utf8");
  } catch {
    return null;
  }
}

export async function writeText(key: string, text: string, contentType = "text/plain"): Promise<void> {
  if (useBlob()) {
    await put(PREFIX + key, text, { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType });
    invalidate(key);
    return;
  }
  const p = localPath(key);
  await fs.mkdir(path.dirname(p), { recursive: true });
  // Write then rename, so two quick saves never interleave into a broken file.
  const tmp = `${p}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
  await fs.writeFile(tmp, text, "utf8");
  await fs.rename(tmp, p);
  invalidate(key);
}

// Parsed once per render. Callers get a shared object: copy it before changing it.
const parsed = cache(async (key: string): Promise<unknown> => {
  const text = await readText(key);
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
});

export async function readJSON<T>(key: string): Promise<T | null> {
  return (await parsed(key)) as T | null;
}

export async function writeJSON(key: string, value: unknown): Promise<void> {
  await writeText(key, JSON.stringify(value, null, 1), "application/json");
}

/** Keys under a folder, sorted ascending. listKeys("snapshots/") -> ["snapshots/2026-11-26.json", ...] */
export const listKeys = cache(async (prefix: string): Promise<string[]> => {
  return unstable_cache(() => listKeysRaw(prefix), ["store-list", prefix], { tags: [listTag(prefix)], revalidate: TTL_S })();
});

async function listKeysRaw(prefix: string): Promise<string[]> {
  if (useBlob()) {
    const keys: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: PREFIX + prefix, cursor });
      keys.push(...page.blobs.map((b) => b.pathname.slice(PREFIX.length)));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return keys.sort();
  }
  const dir = localPath(prefix.endsWith("/") ? prefix : path.dirname(prefix));
  try {
    const names = await fs.readdir(dir);
    const base = prefix.endsWith("/") ? prefix : path.dirname(prefix) + "/";
    return names.map((n) => base + n).filter((k) => k.startsWith(prefix)).sort();
  } catch {
    return [];
  }
}

export async function remove(key: string): Promise<void> {
  if (useBlob()) await del(PREFIX + key);
  else await fs.rm(localPath(key), { force: true });
  invalidate(key);
}
