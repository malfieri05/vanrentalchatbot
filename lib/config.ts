import path from "node:path";

export function getTelegramToken(): string {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) throw new Error("Missing TELEGRAM_BOT_TOKEN");
  return token;
}

export function getOpenAIKey(): string {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) throw new Error("Missing OPENAI_API_KEY");
  return apiKey;
}

export function getOpenAIModel(): string {
  return process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
}

export function getAllowedTelegramUserIds(): Set<number> | null {
  const allowedRaw = process.env.ALLOWED_TELEGRAM_USER_IDS?.trim();
  if (!allowedRaw) return null;
  return new Set(
    allowedRaw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => Number(s))
  );
}

export function getKnowledgeDir(): string | undefined {
  const knowledgeDirEnv = process.env.KNOWLEDGE_DIR?.trim();
  if (!knowledgeDirEnv) return undefined;
  return path.isAbsolute(knowledgeDirEnv)
    ? knowledgeDirEnv
    : path.resolve(process.cwd(), knowledgeDirEnv);
}
