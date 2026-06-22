import { gte } from "drizzle-orm";
import { news } from "../drizzle/schema";
import { getNewsDedupKey, dedupeNewsRows } from "@shared/newsDedup";
import type { getDb } from "./db";

type Db = NonNullable<Awaited<ReturnType<typeof getDb>>>;

const DEDUP_LOOKBACK_DAYS = 90;

/** Carrega chaves de notícias existentes para deduplicação em lote. */
export async function loadExistingDedupKeys(
  db: Db,
  lookbackDays = DEDUP_LOOKBACK_DAYS
): Promise<Set<string>> {
  const since = new Date(Date.now() - lookbackDays * 24 * 60 * 60 * 1000);
  const rows = await db
    .select({ title: news.title, url: news.url })
    .from(news)
    .where(gte(news.createdAt, since));

  return new Set(rows.map((row) => getNewsDedupKey(row.title, row.url)));
}

/** Verifica se a notícia já existe com base em URL normalizada ou título normalizado. */
export function isDuplicateNews(
  existingKeys: Set<string>,
  title: string,
  url?: string | null
): boolean {
  const key = getNewsDedupKey(title, url);
  if (!key || key === "title:") return false;
  return existingKeys.has(key);
}

export async function findDuplicateInDb(
  db: Db,
  title: string,
  url?: string | null
): Promise<boolean> {
  const keys = await loadExistingDedupKeys(db);
  return isDuplicateNews(keys, title, url);
}

export { dedupeNewsRows, getNewsDedupKey };
