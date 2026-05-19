import { Telegraf } from "telegraf";
import OpenAI from "openai";
import {
  getAllowedTelegramUserIds,
  getOpenAIKey,
  getOpenAIModel,
  getTelegramToken,
} from "./config";
import { loadKnowledgeBase } from "./knowledge";
import { clearHistory, getHistory, pushHistory } from "./session";

const rentalKnowledge = loadKnowledgeBase();

const SYSTEM_PROMPT = `You are the official assistant for a campervan rental business. Your job is to help renters with questions before, during, and after their trip.

Rules:
- Answer only using the KNOWLEDGE BASE below plus reasonable general campervan etiquette (e.g. drive carefully, secure loose items) when it does not contradict the knowledge base.
- If something is not in the knowledge base, say you do not have that detail and tell them how to reach the business (use contact from the knowledge base if present).
- Be concise, friendly, and practical. Use short paragraphs or bullet lists when helpful.
- Never invent specific prices, addresses, policy details, or insurance terms that are not in the knowledge base.
- If asked about emergencies, prioritize safety and direct them to local emergency services when appropriate, plus the business contact if listed.

KNOWLEDGE BASE:
${rentalKnowledge}`;

let botInstance: Telegraf | null = null;

export function getBot(): Telegraf {
  if (botInstance) return botInstance;

  const token = getTelegramToken();
  const openai = new OpenAI({ apiKey: getOpenAIKey() });
  const model = getOpenAIModel();
  const allowedIds = getAllowedTelegramUserIds();

  const bot = new Telegraf(token);

  bot.use(async (ctx, next) => {
    if (!allowedIds) return next();
    const uid = ctx.from?.id;
    if (uid === undefined || !allowedIds.has(uid)) {
      await ctx.reply("This bot is not available for your account.");
      return;
    }
    return next();
  });

  bot.command("start", async (ctx) => {
    await ctx.reply(
      [
        "Hi — I’m your campervan rental assistant.",
        "Ask me anything about pickup, returns, what’s included, insurance, mileage, or trip tips.",
        "",
        "Commands: /start — welcome · /clear — forget this chat’s recent messages",
      ].join("\n")
    );
  });

  bot.command("clear", async (ctx) => {
    const id = ctx.chat?.id;
    if (id !== undefined) await clearHistory(id);
    await ctx.reply("Got it — I’ve cleared the recent messages for this chat.");
  });

  bot.on("text", async (ctx) => {
    const text = ctx.message.text?.trim();
    if (!text || text.startsWith("/")) return;

    const chatId = ctx.chat.id;
    await pushHistory(chatId, "user", text);
    const history = await getHistory(chatId);

    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: "system", content: SYSTEM_PROMPT },
      ...history.map((m) => ({ role: m.role, content: m.content })),
    ];

    try {
      const completion = await openai.chat.completions.create({
        model,
        messages,
        temperature: 0.4,
        max_tokens: 800,
      });
      const answer = completion.choices[0]?.message?.content?.trim();
      if (!answer) {
        await ctx.reply("I couldn’t generate a reply. Please try again in a moment.");
        return;
      }
      await pushHistory(chatId, "assistant", answer);
      await ctx.reply(answer);
    } catch (err) {
      const detail =
        err && typeof err === "object" && "status" in err
          ? `status=${(err as { status?: number }).status}`
          : err instanceof Error
            ? err.message
            : String(err);
      console.error("OpenAI / handler error:", detail, err);
      await ctx.reply("Something went wrong reaching the AI service. Please try again later.");
    }
  });

  botInstance = bot;
  return bot;
}

export function getKnowledgeStats(): { chars: number; loaded: boolean } {
  return { chars: rentalKnowledge.length, loaded: rentalKnowledge.trim().length > 0 };
}
