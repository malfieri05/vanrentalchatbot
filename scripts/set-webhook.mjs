/**
 * Point Telegram at your deployed Vercel webhook URL.
 * Usage: WEBHOOK_BASE_URL=https://your-app.vercel.app npm run set-webhook
 */
import "dotenv/config";

const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
const setupSecret = process.env.WEBHOOK_SETUP_SECRET?.trim();
const base =
  process.env.WEBHOOK_BASE_URL?.trim() ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");

if (!token) {
  console.error("Missing TELEGRAM_BOT_TOKEN in .env");
  process.exit(1);
}
if (!base) {
  console.error("Set WEBHOOK_BASE_URL=https://your-app.vercel.app (production URL)");
  process.exit(1);
}

const webhookUrl = `${base.replace(/\/$/, "")}/api/telegram`;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();

const body = {
  url: webhookUrl,
  allowed_updates: ["message", "edited_message"],
  drop_pending_updates: true,
};
if (secret) body.secret_token = secret;

/** Register via Telegram API (default). Use SET_WEBHOOK_VIA_VERCEL=1 to call the Vercel route instead. */
async function registerViaTelegram() {
  const res = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

if (process.env.SET_WEBHOOK_VIA_VERCEL === "1" && setupSecret) {
  const res = await fetch(`${base.replace(/\/$/, "")}/api/telegram/set-webhook`, {
    method: "POST",
    headers: { Authorization: `Bearer ${setupSecret}` },
  });
  const data = await res.json();
  console.log(JSON.stringify(data, null, 2));
  process.exit(data.ok ? 0 : 1);
}

const data = await registerViaTelegram();
console.log("Webhook URL:", webhookUrl);
console.log(JSON.stringify(data, null, 2));
process.exit(data.ok ? 0 : 1);
