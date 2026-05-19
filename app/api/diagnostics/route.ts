import OpenAI from "openai";
import { getOpenAIModel, getOpenAIKey, getTelegramToken } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(req: Request): boolean {
  const setupSecret = process.env.WEBHOOK_SETUP_SECRET?.trim();
  if (!setupSecret) return false;
  return req.headers.get("authorization") === `Bearer ${setupSecret}`;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const runTest = url.searchParams.get("test") === "1";

  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const telegramToken = process.env.TELEGRAM_BOT_TOKEN?.trim();

  const summary = {
    ok: true,
    openaiKeyConfigured: Boolean(openaiKey),
    openaiKeyLength: openaiKey?.length ?? 0,
    openaiModel: getOpenAIModel(),
    telegramTokenConfigured: Boolean(telegramToken),
    redisConfigured: Boolean(
      (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) ||
        (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN)
    ),
    openaiTest: null as { ok: boolean; error?: string } | null,
  };

  if (!runTest) {
    return Response.json({
      ...summary,
      hint: "Add ?test=1 and Authorization: Bearer <WEBHOOK_SETUP_SECRET> to run a live OpenAI check.",
    });
  }

  if (!authorized(req)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    getTelegramToken();
    const openai = new OpenAI({ apiKey: getOpenAIKey() });
    const completion = await openai.chat.completions.create({
      model: getOpenAIModel(),
      messages: [{ role: "user", content: "Reply with exactly: OK" }],
      max_tokens: 5,
    });
    const text = completion.choices[0]?.message?.content?.trim() ?? "";
    summary.openaiTest = { ok: text.length > 0, error: text.length > 0 ? undefined : "Empty response" };
  } catch (err) {
    const message =
      err && typeof err === "object" && "message" in err
        ? String((err as { message?: string }).message)
        : String(err);
    summary.openaiTest = { ok: false, error: message };
    summary.ok = false;
  }

  return Response.json(summary);
}
