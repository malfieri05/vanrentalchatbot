/**
 * Local development: long polling (no Vercel webhook required).
 * Production on Vercel uses POST /api/telegram instead.
 */
import "dotenv/config";
import { getBot, getKnowledgeStats } from "../lib/bot";

const { chars, loaded } = getKnowledgeStats();
if (!loaded) {
  console.warn("No knowledge loaded — add .md files under knowledge/");
} else {
  console.log(`Knowledge base loaded: ${chars.toLocaleString()} characters.`);
}

const bot = getBot();

bot.launch().then(() => {
  console.log("Bot is running (long polling). Press Ctrl+C to stop.");
  console.log("For production, deploy to Vercel and run: npm run set-webhook");
});

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
