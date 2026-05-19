import { getKnowledgeStats } from "@/lib/bot";

export default function Home() {
  const { chars, loaded } = getKnowledgeStats();
  const kv = Boolean(
    (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) ||
      (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN)
  );

  return (
    <main>
      <h1>CamperVan IQ</h1>
      <p>Telegram bot for campervan renters. This site hosts the Telegram webhook API.</p>
      <ul>
        <li>
          Webhook: <code>/api/telegram</code>
        </li>
        <li>Knowledge base: {loaded ? `${chars.toLocaleString()} characters loaded` : "not loaded"}</li>
        <li>Chat memory (Upstash Redis): {kv ? "configured" : "not configured — add Redis for multi-turn memory"}</li>
      </ul>
      <p>
        After deploying, register the webhook via <code>npm run set-webhook</code> (see{" "}
        <code>DEPLOY.md</code>).
      </p>
    </main>
  );
}
