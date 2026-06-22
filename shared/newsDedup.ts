/** Remove acentos e normaliza texto para comparação de títulos. */
export function normalizeNewsTitle(title: string): string {
  return title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const TRACKING_PARAMS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "fbclid",
  "gclid",
  "mc_cid",
  "mc_eid",
];

/** Normaliza URL para comparação (host, path, query sem parâmetros de rastreamento). */
export function normalizeNewsUrl(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    parsed.hash = "";
    parsed.hostname = parsed.hostname.replace(/^www\./i, "").toLowerCase();

    for (const param of TRACKING_PARAMS) {
      parsed.searchParams.delete(param);
    }

    const path = parsed.pathname.replace(/\/+$/, "") || "/";
    const search = parsed.searchParams.toString();
    return `${parsed.hostname}${path}${search ? `?${search}` : ""}`;
  } catch {
    return trimmed.toLowerCase();
  }
}

/** Chave estável para identificar a mesma notícia (URL tem prioridade sobre título). */
export function getNewsDedupKey(title: string, url?: string | null): string {
  const normalizedUrl = url ? normalizeNewsUrl(url) : null;
  if (normalizedUrl) return `url:${normalizedUrl}`;
  return `title:${normalizeNewsTitle(title)}`;
}

/** Remove duplicatas mantendo o registro mais recente (primeiro da lista ordenada). */
export function dedupeNewsRows<T extends { title: string; url?: string | null }>(
  rows: T[]
): T[] {
  const seen = new Set<string>();
  const result: T[] = [];

  for (const row of rows) {
    const key = getNewsDedupKey(row.title, row.url);
    if (!key || key === "title:" || seen.has(key)) continue;
    seen.add(key);
    result.push(row);
  }

  return result;
}
