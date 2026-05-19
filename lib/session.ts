import { Redis } from "@upstash/redis";

export type ChatRole = "user" | "assistant";
export type ChatMessage = { role: ChatRole; content: string };

const MAX_HISTORY_MESSAGES = 20;
const HISTORY_TTL_SECONDS = 60 * 60 * 24 * 14; // 14 days

/** Used when KV is not configured (e.g. local dev); does not persist across serverless invocations. */
const memoryFallback = new Map<number, ChatMessage[]>();

function sessionKey(chatId: number): string {
  return `tg:history:${chatId}`;
}

function getRedis(): Redis | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL?.trim() || process.env.KV_REST_API_URL?.trim();
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim() || process.env.KV_REST_API_TOKEN?.trim();
  if (!url || !token) return null;
  return new Redis({ url, token });
}

function kvConfigured(): boolean {
  return getRedis() !== null;
}

let warnedNoKv = false;

function warnNoKvOnce(): void {
  if (warnedNoKv || kvConfigured()) return;
  warnedNoKv = true;
  console.warn(
    "Redis not configured (add Upstash Redis on Vercel). Chat history will not persist between messages."
  );
}

export async function getHistory(chatId: number): Promise<ChatMessage[]> {
  if (!kvConfigured()) {
    warnNoKvOnce();
    return memoryFallback.get(chatId) ?? [];
  }
  try {
    const redis = getRedis()!;
    const stored = await redis.get<ChatMessage[]>(sessionKey(chatId));
    return Array.isArray(stored) ? stored : [];
  } catch (err) {
    console.error("Redis getHistory failed, using empty history:", err);
    return memoryFallback.get(chatId) ?? [];
  }
}

export async function pushHistory(
  chatId: number,
  role: ChatRole,
  content: string
): Promise<ChatMessage[]> {
  const list = [...(await getHistory(chatId)), { role, content }];
  while (list.length > MAX_HISTORY_MESSAGES) list.shift();

  if (kvConfigured()) {
    try {
      await getRedis()!.set(sessionKey(chatId), list, { ex: HISTORY_TTL_SECONDS });
    } catch (err) {
      console.error("Redis pushHistory failed, using in-memory fallback:", err);
      memoryFallback.set(chatId, list);
    }
  } else {
    warnNoKvOnce();
    memoryFallback.set(chatId, list);
  }
  return list;
}

export async function clearHistory(chatId: number): Promise<void> {
  memoryFallback.delete(chatId);
  if (!kvConfigured()) {
    warnNoKvOnce();
    return;
  }
  await getRedis()!.del(sessionKey(chatId));
}
