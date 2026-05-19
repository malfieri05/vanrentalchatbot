import fs from "node:fs";
import path from "node:path";
import { getKnowledgeDir } from "./config";

const defaultDir = path.join(process.cwd(), "knowledge");

/** All `*.md` in the folder, sorted by filename (use numeric prefixes like 01-, 02- for order). */
export function loadKnowledgeBase(dir?: string): string {
  const base = dir ?? getKnowledgeDir() ?? defaultDir;
  if (!fs.existsSync(base)) return "";

  const names = fs
    .readdirSync(base)
    .filter((f) => f.endsWith(".md"))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  const chunks: string[] = [];
  for (const name of names) {
    const full = path.join(base, name);
    if (!fs.statSync(full).isFile()) continue;
    const body = fs.readFileSync(full, "utf8").trim();
    if (body.length === 0) continue;
    chunks.push(`## File: ${name}\n\n${body}`);
  }

  return chunks.join("\n\n---\n\n");
}
