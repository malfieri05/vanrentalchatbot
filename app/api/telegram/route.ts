import type { Update } from "telegraf/types";
import { getBot } from "@/lib/bot";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function webhookSecret(): string | undefined {
  return process.env.TELEGRAM_WEBHOOK_SECRET?.trim() || undefined;
}

export async function POST(req: Request) {
  const expectedSecret = webhookSecret();
  if (expectedSecret) {
    const header = req.headers.get("x-telegram-bot-api-secret-token");
    if (header !== expectedSecret) {
      return new Response("Unauthorized", { status: 401 });
    }
  }

  let update: unknown;
  try {
    update = await req.json();
  } catch {
    return new Response("Bad Request", { status: 400 });
  }

  try {
    await getBot().handleUpdate(update as Update);
  } catch (err) {
    console.error("Telegram webhook error:", err);
    return new Response("Internal Server Error", { status: 500 });
  }

  return Response.json({ ok: true });
}

export async function GET() {
  const { chars, loaded } = await import("@/lib/bot").then((m) => m.getKnowledgeStats());
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  return Response.json({
    ok: true,
    mode: "webhook",
    knowledgeLoaded: loaded,
    knowledgeChars: chars,
    openaiKeyConfigured: Boolean(openaiKey),
    openaiModel: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
    redisConfigured: Boolean(
      (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) ||
        (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN)
    ),
  });
}
