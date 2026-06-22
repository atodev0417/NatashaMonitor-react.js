/**
 * Handler: POST /api/scheduled/collect-news
 * Recebe notícias coletadas pelo AGENT cron, salva no banco com análise de sentimento
 * e dispara alertas automáticos por e-mail quando necessário.
 *
 * Frequência recomendada do AGENT cron: a cada 4 horas (UTC: 0 0 star/4 star star star).
 * O handler também ignora chamadas mais frequentes que NEWS_COLLECT_INTERVAL_HOURS (padrão 4h)
 * para reduzir consumo da API Gemini.
 */

import type { Request, Response } from "express";
import { z } from "zod";
import { getDb } from "../db";
import { news, portals, alertSettings } from "../../drizzle/schema";
import { eq, gte, sql, and } from "drizzle-orm";
import { invokeLLM } from "../_core/llm";
import { sdk } from "../_core/sdk";
import { sendNegativeAlert, sendUrgentAlert } from "../email";
import { ENV } from "../_core/env";
import {
  getNewsDedupKey,
  isDuplicateNews,
  loadExistingDedupKeys,
} from "../newsDedup";

/** Última coleta automática bem-sucedida (throttle em memória por instância). */
let lastAutomatedCollectAt: number | null = null;

function getCollectMinIntervalMs(): number {
  return ENV.newsCollectIntervalHours * 60 * 60 * 1000;
}

function shouldThrottleCollect(): { throttled: boolean; nextEligibleAt?: Date } {
  if (lastAutomatedCollectAt === null) return { throttled: false };
  const elapsed = Date.now() - lastAutomatedCollectAt;
  const minInterval = getCollectMinIntervalMs();
  if (elapsed >= minInterval) return { throttled: false };
  return {
    throttled: true,
    nextEligibleAt: new Date(lastAutomatedCollectAt + minInterval),
  };
}

// Schema mais tolerante: portalUrl pode ser URL ou string simples (nome do portal)
const newsItemSchema = z.object({
  portalUrl: z.string().min(1), // aceita URL ou nome do portal
  title: z.string().min(1),
  summary: z.string().optional(),
  url: z.string().optional(), // URL da notícia (não obrigatória ser válida)
  publishedAt: z.string().optional(),
});

const payloadSchema = z.object({
  items: z.array(newsItemSchema),
});

/** Extrai o hostname de uma URL ou retorna a string original normalizada */
function normalizePortalIdentifier(value: string): string {
  try {
    const url = new URL(value);
    return url.hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    // Não é URL — retorna string normalizada (pode ser nome do portal)
    return value.toLowerCase().trim();
  }
}

/** Extrai hostname de uma URL cadastrada no banco */
function extractHostname(url: string): string {
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return url.toLowerCase().trim();
  }
}

/** Encontra o portal mais compatível com o identificador fornecido */
function findBestPortalMatch(
  identifier: string,
  allPortals: Array<{ id: number; name: string; url: string }>
): (typeof allPortals)[0] | undefined {
  const normalizedInput = normalizePortalIdentifier(identifier);

  // 1. Tenta match exato por hostname
  for (const portal of allPortals) {
    const portalHostname = extractHostname(portal.url);
    if (portalHostname === normalizedInput) return portal;
  }

  // 2. Tenta match parcial por hostname (um contém o outro)
  for (const portal of allPortals) {
    const portalHostname = extractHostname(portal.url);
    if (normalizedInput.includes(portalHostname) || portalHostname.includes(normalizedInput)) {
      return portal;
    }
  }

  // 3. Tenta match por nome do portal (case-insensitive)
  const inputLower = identifier.toLowerCase();
  for (const portal of allPortals) {
    const nameLower = portal.name.toLowerCase();
    if (nameLower.includes(inputLower) || inputLower.includes(nameLower)) {
      return portal;
    }
  }

  // 4. Tenta match por palavras-chave do nome
  const inputWords = inputLower.split(/[\s\-_.\/]+/).filter((w) => w.length > 3);
  for (const portal of allPortals) {
    const nameLower = portal.name.toLowerCase();
    for (const word of inputWords) {
      if (nameLower.includes(word)) return portal;
    }
  }

  return undefined;
}

/** Analisa sentimento de uma notícia usando o LLM integrado */
async function analyzeSentiment(title: string, summary: string) {
  try {
    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: `Você é um analista político especializado em monitoramento de imprensa para candidatos políticos brasileiros.
Analise o sentimento da notícia em relação à candidata Dra. Natasha (candidata a governadora de Mato Grosso).
Responda APENAS com JSON válido: {"sentiment":"positiva"|"neutra"|"negativa","reason":"explicação breve em até 100 caracteres","score":1-10}
Score: 1-3=muito negativo, 4-6=neutro, 7-10=positivo.`,
        },
        {
          role: "user",
          content: `Título: ${title}\nResumo: ${summary || "Sem resumo disponível"}`,
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "sentiment_analysis",
          strict: true,
          schema: {
            type: "object",
            properties: {
              sentiment: { type: "string", enum: ["positiva", "neutra", "negativa"] },
              reason: { type: "string" },
              score: { type: "integer" },
            },
            required: ["sentiment", "reason", "score"],
            additionalProperties: false,
          },
        },
      },
    });

    const content = response.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(typeof content === "string" ? content : JSON.stringify(content));
    return {
      sentiment: (parsed.sentiment ?? "neutra") as "positiva" | "neutra" | "negativa",
      reason: (parsed.reason ?? "") as string,
      score: (parsed.score ?? 5) as number,
    };
  } catch {
    return { sentiment: "neutra" as const, reason: "Erro na análise", score: 5 };
  }
}

/** Verifica se deve disparar alerta de pico negativo e envia e-mail */
async function checkAndSendAlerts(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  newNegatives: Array<{ title: string; source: string; url?: string; score: number; reason: string }>,
  dashboardUrl: string
) {
  try {
    const settings = await db.select().from(alertSettings).limit(1);
    if (!settings.length || !settings[0]) return;
    const config = settings[0];

    if (!config.recipients) return;
    const recipients = config.recipients.split(",").map((e) => e.trim()).filter(Boolean);
    if (!recipients.length) return;

    // Alerta urgente: notícia com score muito baixo
    if (config.alertOnUrgent) {
      for (const item of newNegatives) {
        if (item.score <= (config.urgentScoreThreshold ?? 3)) {
          await sendUrgentAlert({
            to: recipients,
            title: item.title,
            source: item.source,
            reason: item.reason,
            url: item.url,
            dashboardUrl,
          });
        }
      }
    }

    // Alerta de pico negativo: compara últimas 24h com 24h anteriores
    if (config.alertOnNegativePeak && newNegatives.length > 0) {
      const now = new Date();
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const twoDaysAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);

      const [last24] = await db
        .select({ count: sql<number>`count(*)` })
        .from(news)
        .where(gte(news.publishedAt, yesterday));

      const [prev24] = await db
        .select({ count: sql<number>`count(*)` })
        .from(news)
        .where(gte(news.publishedAt, twoDaysAgo));

      const currentCount = Number(last24?.count ?? 0);
      const prevCount = Number(prev24?.count ?? 1);
      const changePercent = Math.round(((currentCount - prevCount) / Math.max(prevCount, 1)) * 100);

      if (changePercent >= (config.negativeThreshold ?? 20)) {
        const lastNeg = newNegatives[0];
        if (lastNeg) {
          await sendNegativeAlert({
            to: recipients,
            percentage: changePercent,
            count: currentCount,
            lastNews: {
              title: lastNeg.title,
              source: lastNeg.source,
              url: lastNeg.url,
            },
            dashboardUrl,
          });
        }
      }
    }
  } catch (err) {
    console.error("[collect-news] Erro ao verificar alertas:", err);
  }
}

export async function collectNewsHandler(req: Request, res: Response) {
  try {
    // Autentica a requisição — aceita apenas chamadas do cron
    const user = await sdk.authenticateRequest(req);
    if (!user.isCron) {
      return res.status(403).json({ error: "cron-only endpoint" });
    }

    const throttle = shouldThrottleCollect();
    if (throttle.throttled) {
      console.log(
        `[collect-news] Throttled — próxima coleta após ${throttle.nextEligibleAt?.toISOString()} (intervalo: ${ENV.newsCollectIntervalHours}h)`
      );
      return res.json({
        ok: true,
        throttled: true,
        intervalHours: ENV.newsCollectIntervalHours,
        nextEligibleAt: throttle.nextEligibleAt?.toISOString(),
        saved: 0,
        skipped: 0,
      });
    }

    // Valida o payload
    const parsed = payloadSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Payload inválido", details: parsed.error.issues });
    }

    const db = await getDb();
    if (!db) {
      return res.status(500).json({ error: "Banco de dados indisponível" });
    }

    // Busca todos os portais ativos
    const allPortals = await db.select().from(portals).where(eq(portals.active, true));

    // Chaves de notícias já existentes (deduplicação por URL ou título normalizado)
    const existingKeys = await loadExistingDedupKeys(db);

    let saved = 0;
    let skipped = 0;
    const errors: string[] = [];
    const newNegatives: Array<{ title: string; source: string; url?: string; score: number; reason: string }> = [];

    for (const item of parsed.data.items) {
      try {
        // Tenta encontrar o portal com matching robusto
        const portal = findBestPortalMatch(item.portalUrl, allPortals);

        if (!portal) {
          console.warn(`[collect-news] Portal não encontrado para: ${item.portalUrl}`);
          skipped++;
          continue;
        }

        // Deduplicação: mesma URL (normalizada) ou mesmo título (normalizado)
        if (isDuplicateNews(existingKeys, item.title, item.url)) {
          skipped++;
          continue;
        }

        const analysis = await analyzeSentiment(item.title, item.summary ?? "");

        // Normaliza e valida a URL da notícia
        // Rejeita URLs que são apenas a raiz do portal (sem slug/path específico)
        let newsUrl: string | null = null;
        if (item.url) {
          try {
            const parsedUrl = new URL(item.url);
            const pathDepth = parsedUrl.pathname.replace(/\/$/, '').split('/').filter(Boolean).length;
            const hasQueryParams = parsedUrl.search.length > 1;
            // URL válida apenas se tiver path com pelo menos 1 segmento OU parâmetros de busca
            if (pathDepth >= 1 || hasQueryParams) {
              newsUrl = item.url;
            } else {
              console.warn(`[collect-news] URL rejeitada (apenas raiz do portal): ${item.url}`);
            }
          } catch {
            newsUrl = null; // URL malformada, ignora
          }
        }

        await db.insert(news).values({
          portalId: portal.id,
          portalName: portal.name,
          title: item.title,
          summary: item.summary ?? null,
          url: newsUrl,
          sentiment: analysis.sentiment,
          sentimentScore: analysis.score,
          sentimentReason: analysis.reason,
          publishedAt: item.publishedAt ? new Date(item.publishedAt) : new Date(),
        });

        existingKeys.add(getNewsDedupKey(item.title, newsUrl ?? item.url));

        if (analysis.sentiment === "negativa") {
          newNegatives.push({
            title: item.title,
            source: portal.name,
            url: newsUrl ?? undefined,
            score: analysis.score,
            reason: analysis.reason,
          });
        }

        saved++;
      } catch (err) {
        errors.push(String(err));
      }
    }

    // Verifica e dispara alertas automáticos por e-mail
    const dashboardUrl = `${req.protocol}://${req.get("host")}`;
    await checkAndSendAlerts(db, newNegatives, dashboardUrl);

    console.log(`[collect-news] Saved: ${saved}, Skipped: ${skipped}, Errors: ${errors.length}, Negatives: ${newNegatives.length}`);
    lastAutomatedCollectAt = Date.now();
    return res.json({ ok: true, saved, skipped, errors: errors.slice(0, 5) });
  } catch (err) {
    console.error("[collect-news] Handler error:", err);
    return res.status(500).json({ error: String(err) });
  }
}
