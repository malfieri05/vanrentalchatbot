import { getTelegramToken } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorize(req: Request): boolean {
  const setupSecret = process.env.WEBHOOK_SETUP_SECRET?.trim();
  if (!setupSecret) return false;
  const auth = req.headers.get("authorization");
  return auth === `Bearer ${setupSecret}`;
}

function resolveWebhookUrl(req: Request): string | null {
  const fromQuery = new URL(req.url).searchParams.get("url")?.trim();
  if (fromQuery) return fromQuery;

  const base = process.env.WEBHOOK_BASE_URL?.trim();
  if (base) return `${base.replace(/\/$/, "")}/api/telegram`;

  const vercel = process.env.VERCEL_URL?.trim();
  if (vercel) return `https://${vercel}/api/telegram`;

  return null;
}

/** Register (or refresh) the Telegram webhook. Call once after deploy. */
export async function POST(req: Request) {
  if (!authorize(req)) {
    return Response.json(
      {
        error:
          "Unauthorized. Set WEBHOOK_SETUP_SECRET and send Authorization: Bearer <secret>.",
      },
      { status: 401 }
    );
  }

  const webhookUrl = resolveWebhookUrl(req);
  if (!webhookUrl) {
    return Response.json(
      {
        error:
          "Missing webhook URL. Set WEBHOOK_BASE_URL, deploy on Vercel (VERCEL_URL), or pass ?url=https://your-domain/api/telegram",
      },
      { status: 400 }
    );
  }

  const token = getTelegramToken();
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();

  const body: Record<string, unknown> = {
    url: webhookUrl,
    allowed_updates: ["message", "edited_message"],
    drop_pending_updates: true,
  };
  if (secret) body.secret_token = secret;

  const res = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();

  return Response.json({
    ok: data.ok === true,
    webhookUrl,
    telegram: data,
  });
}
