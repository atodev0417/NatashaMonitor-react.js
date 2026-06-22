/**
 * Handler: POST /api/scheduled/collect-ai-news
 * Recebe notícias de IA coletadas pelo AGENT cron diário.
 * O agente navega nas principais fontes nacionais e de MT, sumariza com LLM e envia aqui.
 */

import type { Request, Response } from "express";
import { z } from "zod";
import { getDb } from "../db";
import { aiNews } from "../../drizzle/schema";
import { sdk } from "../_core/sdk";

const aiNewsItemSchema = z.object({
  source: z.string().min(1),
  sourceUrl: z.string().url().optional(),
  title: z.string().min(1),
  summary: z.string().min(1),
  url: z.string().url().optional(),
  category: z.string().optional(),
  relevance: z.enum(["alta", "media", "baixa"]).optional(),
  publishedAt: z.string().optional(),
});

const payloadSchema = z.object({
  items: z.array(aiNewsItemSchema),
});

export async function collectAiNewsHandler(req: Request, res: Response) {
  try {
    // Autentica — aceita apenas chamadas do cron
    const user = await sdk.authenticateRequest(req);
    if (!user.isCron) {
      return res.status(403).json({ error: "cron-only endpoint" });
    }

    const parsed = payloadSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Payload inválido", details: parsed.error.issues });
    }

    const db = await getDb();
    if (!db) {
      return res.status(500).json({ error: "Banco de dados indisponível" });
    }

    let saved = 0;
    const errors: string[] = [];

    for (const item of parsed.data.items) {
      try {
        await db.insert(aiNews).values({
          source: item.source,
          sourceUrl: item.sourceUrl ?? null,
          title: item.title,
          summary: item.summary,
          url: item.url ?? null,
          category: item.category ?? "IA Geral",
          relevance: item.relevance ?? "media",
          publishedAt: item.publishedAt ? new Date(item.publishedAt) : new Date(),
          collectedAt: new Date(),
        });
        saved++;
      } catch (err) {
        errors.push(String(err));
      }
    }

    console.log(`[collect-ai-news] Saved: ${saved}, Errors: ${errors.length}`);
    return res.json({ ok: true, saved, errors: errors.slice(0, 5) });
  } catch (err) {
    console.error("[collect-ai-news] Handler error:", err);
    return res.status(500).json({ error: String(err) });
  }
}
