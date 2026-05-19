# Deploy CamperVan IQ to Vercel

## 1. Push to GitHub

Create a repo and push this project (do not commit `.env`).

## 2. Import on Vercel

1. [vercel.com/new](https://vercel.com/new) → Import your repository.
2. Framework: **Next.js** (auto-detected).
3. Add **Environment Variables** (Production + Preview):

| Variable | Required | Notes |
|----------|----------|--------|
| `TELEGRAM_BOT_TOKEN` | Yes | From @BotFather |
| `OPENAI_API_KEY` | Yes | OpenAI API key |
| `OPENAI_MODEL` | No | Default `gpt-4o-mini` |
| `ALLOWED_TELEGRAM_USER_IDS` | No | Leave empty for all renters |
| `TELEGRAM_WEBHOOK_SECRET` | Recommended | Random string; Telegram sends it on each webhook |
| `WEBHOOK_SETUP_SECRET` | Recommended | Protects `/api/telegram/set-webhook` |
| `WEBHOOK_BASE_URL` | Yes (for script) | e.g. `https://your-app.vercel.app` |

4. Deploy.

## 3. Upstash Redis (chat memory between messages)

Without Redis, each message is answered on its own (no follow-up context).

1. Vercel project → **Storage** → **Create** → **Upstash Redis** (Marketplace).
2. Connect to the project (adds `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`).
3. **Redeploy** so the bot picks up the new env vars.

## 4. Register the Telegram webhook

After the first successful deploy:

```bash
WEBHOOK_BASE_URL=https://your-app.vercel.app npm run set-webhook
```

Or call the API:

```bash
curl -X POST "https://your-app.vercel.app/api/telegram/set-webhook" \
  -H "Authorization: Bearer YOUR_WEBHOOK_SETUP_SECRET"
```

**Important:** Stop local `npm run dev:poll` before going live — only one bot endpoint (webhook **or** polling) should be active.

Check webhook:

```bash
curl "https://api.telegram.org/bot<TOKEN>/getWebhookInfo"
```

## 5. Test

Message **@CamperVanHelpBot** on Telegram. You should get replies without your Mac running.

Health check: `https://your-app.vercel.app/api/telegram` (GET).

## Local development

| Command | Use |
|---------|-----|
| `npm run dev` | Next.js (webhook routes; use with `vercel dev` + tunnel for full webhook test) |
| `npm run dev:poll` | Classic long polling on your Mac (easiest local test) |

## Costs (rough)

- **Vercel Hobby**: often $0 at your traffic.
- **Upstash Redis**: small free tier; likely $0 at your volume.
- **OpenAI**: ~$0.07/month at ~15 questions × 4–5 trips.
