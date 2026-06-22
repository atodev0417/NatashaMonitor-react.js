import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { news, portals } from "../../drizzle/schema";
import { desc, eq, gte, and } from "drizzle-orm";
import { invokeLLM } from "../_core/llm";
import type { News } from "../../drizzle/schema";
import { dedupeNewsRows, findDuplicateInDb } from "../newsDedup";

/** Analisa o sentimento de uma notícia usando o LLM integrado */
async function analyzeSentiment(title: string, summary: string): Promise<{
  sentiment: "positiva" | "neutra" | "negativa";
  reason: string;
  score: number;
}> {
  const response = await invokeLLM({
    messages: [
      {
        role: "system",
        content: `Você é um analista político especializado em monitoramento de imprensa para candidatos políticos brasileiros.
Analise o sentimento da notícia em relação à candidata Dra. Natasha (candidata a governadora de Mato Grosso).
Responda APENAS com JSON válido no formato: {"sentiment":"positiva"|"neutra"|"negativa","reason":"explicação breve","score":1-10}
Score: 1-3=muito negativo, 4-6=neutro, 7-10=positivo.`,
      },
      {
        role: "user",
        content: `Título: ${title}\nResumo: ${summary}`,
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
    sentiment: parsed.sentiment ?? "neutra",
    reason: parsed.reason ?? "",
    score: parsed.score ?? 5,
  };
}

export const newsRouter = router({
  /** Lista as últimas notícias — aceita filtro por período (hours) e limite */
  list: publicProcedure
    .input(z.object({
      limit: z.number().default(20),
      hours: z.number().optional(), // se informado, filtra apenas notícias dentro deste período
    }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      const limit = input?.limit ?? 20;
      // Busca mais registros para compensar duplicatas removidas na exibição
      const fetchLimit = Math.min(limit * 3, 3000);

      if (input?.hours) {
        const since = new Date(Date.now() - input.hours * 60 * 60 * 1000);
        const rows = await db
          .select()
          .from(news)
          .where(gte(news.publishedAt, since))
          .orderBy(desc(news.publishedAt))
          .limit(fetchLimit);
        return dedupeNewsRows(rows).slice(0, limit);
      }

      const rows = await db
        .select()
        .from(news)
        .orderBy(desc(news.publishedAt))
        .limit(fetchLimit);
      return dedupeNewsRows(rows).slice(0, limit);
    }),

  /** Adiciona uma notícia manualmente e analisa o sentimento via IA */
  create: publicProcedure
    .input(
      z.object({
        portalId: z.number(),
        title: z.string().min(1),
        summary: z.string().optional(),
        url: z.string().url().optional(),
        publishedAt: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Banco de dados indisponível");

      const [portal] = await db.select().from(portals).where(eq(portals.id, input.portalId)).limit(1);
      if (!portal) throw new Error("Portal não encontrado");

      if (await findDuplicateInDb(db, input.title, input.url)) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Esta notícia já está cadastrada (mesma URL ou título).",
        });
      }

      const analysis = await analyzeSentiment(input.title, input.summary ?? "");

      await db.insert(news).values({
        portalId: input.portalId,
        portalName: portal.name,
        title: input.title,
        summary: input.summary ?? null,
        url: input.url ?? null,
        sentiment: analysis.sentiment,
        sentimentScore: analysis.score,
        sentimentReason: analysis.reason,
        publishedAt: input.publishedAt ? new Date(input.publishedAt) : new Date(),
      });

      return { success: true, sentiment: analysis.sentiment, reason: analysis.reason };
    }),

  /** Gera alertas dinâmicos baseados nos dados reais de coleta e sentimento */
  dynamicAlerts: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];

    const now = new Date();
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const since48h = new Date(Date.now() - 48 * 60 * 60 * 1000);

    // Busca notícias das últimas 24h e das 24h anteriores (sem duplicatas)
    const current24h = dedupeNewsRows(
      await db
        .select({ sentiment: news.sentiment, title: news.title, portalName: news.portalName, publishedAt: news.publishedAt, url: news.url })
        .from(news)
        .where(gte(news.publishedAt, since24h))
        .orderBy(desc(news.publishedAt))
    );

    const prev24h = dedupeNewsRows(
      await db
        .select({ sentiment: news.sentiment, title: news.title, url: news.url })
        .from(news)
        .where(and(gte(news.publishedAt, since48h), gte(news.createdAt, since48h)))
    );

    const count = (arr: { sentiment: string }[], s: string) =>
      arr.filter((n) => n.sentiment === s).length;

    const posAtual = count(current24h, "positiva");
    const negAtual = count(current24h, "negativa");
    const neuAtual = count(current24h, "neutra");
    const totalAtual = current24h.length;

    const posAnterior = count(prev24h, "positiva");
    const negAnterior = count(prev24h, "negativa");

    const fmt = (d: Date) =>
      d.toLocaleString("pt-BR", {
        day: "2-digit", month: "2-digit", year: "numeric",
        hour: "2-digit", minute: "2-digit",
        timeZone: "America/Cuiaba",
      });

    type AlertType = "negative" | "positive" | "update";
    const alerts: { id: string; type: AlertType; title: string; description: string; timestamp: string; icon: string }[] = [];

    if (totalAtual === 0) {
      // Sem dados nas últimas 24h
      alerts.push({
        id: "no-data",
        type: "update",
        title: "Aguardando coleta",
        description: "Nenhuma notícia coletada nas últimas 24 horas. O sistema irá coletar automaticamente em breve.",
        timestamp: fmt(now),
        icon: "⏳",
      });
    } else {
      // Alerta de sentimento dominante
      const pctNeg = totalAtual > 0 ? Math.round((negAtual / totalAtual) * 100) : 0;
      const pctPos = totalAtual > 0 ? Math.round((posAtual / totalAtual) * 100) : 0;

      if (pctNeg >= 50) {
        const worstNews = current24h.find((n) => n.sentiment === "negativa");
        alerts.push({
          id: "high-negative",
          type: "negative",
          title: "Alerta: maioria negativa",
          description: `${pctNeg}% das ${totalAtual} notícias das últimas 24h são negativas. Notícia mais recente: "${worstNews?.title?.slice(0, 60) ?? ""}..." (${worstNews?.portalName ?? ""})`,
          timestamp: worstNews ? fmt(new Date(worstNews.publishedAt)) : fmt(now),
          icon: "⚠️",
        });
      } else if (pctNeg >= 30) {
        alerts.push({
          id: "moderate-negative",
          type: "negative",
          title: "Atenção: menções negativas",
          description: `${negAtual} notícia(s) negativa(s) nas últimas 24h (${pctNeg}% do total). Monitore a cobertura.`,
          timestamp: fmt(now),
          icon: "📉",
        });
      }

      if (pctPos >= 50) {
        const bestNews = current24h.find((n) => n.sentiment === "positiva");
        alerts.push({
          id: "high-positive",
          type: "positive",
          title: "Cobertura favorável",
          description: `${pctPos}% das notícias são positivas. Notícia de destaque: "${bestNews?.title?.slice(0, 60) ?? ""}..." (${bestNews?.portalName ?? ""})`,
          timestamp: bestNews ? fmt(new Date(bestNews.publishedAt)) : fmt(now),
          icon: "📈",
        });
      } else if (pctPos >= 30 && pctNeg < 30) {
        alerts.push({
          id: "moderate-positive",
          type: "positive",
          title: "Tendência positiva",
          description: `${posAtual} notícia(s) positiva(s) e ${neuAtual} neutra(s) nas últimas 24h. Sentimento geral favorável.`,
          timestamp: fmt(now),
          icon: "✅",
        });
      }

      // Alerta de variação em relação ao período anterior
      if (negAnterior > 0 && negAtual > negAnterior * 1.5) {
        const aumento = Math.round(((negAtual - negAnterior) / negAnterior) * 100);
        alerts.push({
          id: "neg-spike",
          type: "negative",
          title: "Pico de menções negativas",
          description: `Aumento de ${aumento}% nas menções negativas em relação às 24h anteriores (${negAnterior} → ${negAtual}).`,
          timestamp: fmt(now),
          icon: "🚨",
        });
      } else if (posAnterior > 0 && posAtual > posAnterior * 1.5) {
        const aumento = Math.round(((posAtual - posAnterior) / posAnterior) * 100);
        alerts.push({
          id: "pos-spike",
          type: "positive",
          title: "Aumento de menções positivas",
          description: `Aumento de ${aumento}% nas menções positivas em relação às 24h anteriores (${posAnterior} → ${posAtual}).`,
          timestamp: fmt(now),
          icon: "📈",
        });
      }

      // Resumo geral sempre presente
      alerts.push({
        id: "summary",
        type: "update",
        title: `${totalAtual} menções nas últimas 24h`,
        description: `${posAtual} positiva(s) • ${neuAtual} neutra(s) • ${negAtual} negativa(s). Última coleta: ${current24h[0] ? fmt(new Date(current24h[0].publishedAt)) : "—"}.`,
        timestamp: fmt(now),
        icon: "📊",
      });
    }

    // Retorna no máximo 3 alertas (os mais relevantes)
    return alerts.slice(0, 3);
  }),

  /** Retorna estatísticas reais do banco para os cards do dashboard */
  stats: publicProcedure
    .input(z.object({ hours: z.number().default(24) }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;

      const hours = input?.hours ?? 24;
      const since = new Date(Date.now() - hours * 60 * 60 * 1000);

      // Período atual (sem duplicatas)
      const current = dedupeNewsRows(
        await db
          .select({ sentiment: news.sentiment, title: news.title, url: news.url })
          .from(news)
          .where(gte(news.publishedAt, since))
      );

      // Período anterior (sem duplicatas)
      const prevSince = new Date(Date.now() - hours * 2 * 60 * 60 * 1000);
      const previous = dedupeNewsRows(
        await db
          .select({ sentiment: news.sentiment, title: news.title, url: news.url })
          .from(news)
          .where(and(gte(news.publishedAt, prevSince), gte(news.createdAt, prevSince)))
      );

      const count = (arr: typeof current, s: string) =>
        arr.filter((n: Pick<News, "sentiment">) => n.sentiment === s).length;

      const posAtual = count(current, "positiva");
      const neuAtual = count(current, "neutra");
      const negAtual = count(current, "negativa");
      const totalAtual = current.length;

      const posAnterior = count(previous, "positiva") || 1;
      const neuAnterior = count(previous, "neutra") || 1;
      const negAnterior = count(previous, "negativa") || 1;

      const pct = (atual: number, anterior: number) =>
        Math.round(((atual - anterior) / anterior) * 100);

      return {
        positivas: { value: posAtual, change: pct(posAtual, posAnterior) },
        neutras: { value: neuAtual, change: pct(neuAtual, neuAnterior) },
        negativas: { value: negAtual, change: pct(negAtual, negAnterior) },
        total: { value: totalAtual, change: 0 },
        hasData: totalAtual > 0,
      };
    }),

  /**
   * Série temporal real agrupada por período.
   * Retorna pontos para o gráfico de linha (24h, 48h ou 72h).
   * Cada ponto representa um intervalo de tempo com contagem por sentimento.
   */
  timeSeries: publicProcedure
    .input(z.object({ hours: z.number().default(24) }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      const hours = input?.hours ?? 24;
      const since = new Date(Date.now() - hours * 60 * 60 * 1000);

      const rows = dedupeNewsRows(
        await db
          .select({ sentiment: news.sentiment, title: news.title, url: news.url, publishedAt: news.publishedAt })
          .from(news)
          .where(gte(news.publishedAt, since))
          .orderBy(news.publishedAt)
      );

      if (rows.length === 0) return [];

      // Divide o período em 6 intervalos iguais
      const intervalMs = (hours * 60 * 60 * 1000) / 6;
      const nowMs = Date.now();
      const sinceMs = since.getTime();

      const points = Array.from({ length: 6 }, (_, i) => {
        const startMs = sinceMs + i * intervalMs;
        const endMs = startMs + intervalMs;
        const label = i === 5
          ? "Agora"
          : `-${Math.round((hours / 6) * (5 - i))}h`;

        const bucket = rows.filter((r) => {
          const t = new Date(r.publishedAt).getTime();
          return t >= startMs && t < endMs;
        });

        return {
          time: label,
          positivas: bucket.filter((r) => r.sentiment === "positiva").length,
          neutras:   bucket.filter((r) => r.sentiment === "neutra").length,
          negativas: bucket.filter((r) => r.sentiment === "negativa").length,
        };
      });

      return points;
    }),

  /**
   * Notificações para o sino do cabeçalho.
   * Retorna os alertas dinâmicos formatados como notificações com id, tipo, título, mensagem e hora.
   */
  bellNotifications: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];

    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const since48h = new Date(Date.now() - 48 * 60 * 60 * 1000);

    const current24h = dedupeNewsRows(
      await db
        .select({ sentiment: news.sentiment, title: news.title, portalName: news.portalName, publishedAt: news.publishedAt, url: news.url })
        .from(news)
        .where(gte(news.publishedAt, since24h))
        .orderBy(desc(news.publishedAt))
    );

    const prev24h = dedupeNewsRows(
      await db
        .select({ sentiment: news.sentiment, title: news.title, url: news.url })
        .from(news)
        .where(and(gte(news.publishedAt, since48h), gte(news.createdAt, since48h)))
    );

    const count = (arr: { sentiment: string }[], s: string) =>
      arr.filter((n) => n.sentiment === s).length;

    const posAtual  = count(current24h, "positiva");
    const negAtual  = count(current24h, "negativa");
    const neuAtual  = count(current24h, "neutra");
    const total     = current24h.length;
    const negAnterior = count(prev24h, "negativa");
    const posAnterior = count(prev24h, "positiva");

    const fmt = (d: Date) =>
      d.toLocaleString("pt-BR", {
        day: "2-digit", month: "2-digit", year: "numeric",
        hour: "2-digit", minute: "2-digit",
        timeZone: "America/Cuiaba",
      });
    const now = new Date();

    type NType = "negative" | "positive" | "info";
    const notifications: { id: number; type: NType; title: string; message: string; time: string }[] = [];

    if (total === 0) {
      notifications.push({
        id: 1,
        type: "info",
        title: "Aguardando coleta",
        message: "Nenhuma notícia coletada nas últimas 24h. O cron irá coletar em breve.",
        time: fmt(now),
      });
    } else {
      const pctNeg = Math.round((negAtual / total) * 100);
      const pctPos = Math.round((posAtual / total) * 100);

      if (negAnterior > 0 && negAtual > negAnterior * 1.5) {
        const aumento = Math.round(((negAtual - negAnterior) / negAnterior) * 100);
        notifications.push({
          id: 10,
          type: "negative",
          title: "Pico de menções negativas",
          message: `Aumento de ${aumento}% nas negativas (${negAnterior} → ${negAtual}).`,
          time: fmt(now),
        });
      } else if (pctNeg >= 50) {
        notifications.push({
          id: 11,
          type: "negative",
          title: "Alerta: maioria negativa",
          message: `${pctNeg}% das ${total} notícias das últimas 24h são negativas.`,
          time: fmt(now),
        });
      } else if (pctNeg >= 30) {
        notifications.push({
          id: 12,
          type: "negative",
          title: "Menções negativas elevadas",
          message: `${negAtual} notícia(s) negativa(s) nas últimas 24h (${pctNeg}% do total).`,
          time: fmt(now),
        });
      }

      if (posAnterior > 0 && posAtual > posAnterior * 1.5) {
        const aumento = Math.round(((posAtual - posAnterior) / posAnterior) * 100);
        notifications.push({
          id: 20,
          type: "positive",
          title: "Aumento de menções positivas",
          message: `Aumento de ${aumento}% nas positivas (${posAnterior} → ${posAtual}).`,
          time: fmt(now),
        });
      } else if (pctPos >= 50) {
        notifications.push({
          id: 21,
          type: "positive",
          title: "Cobertura favorável",
          message: `${pctPos}% das notícias são positivas. Sentimento geral ótimo.`,
          time: fmt(now),
        });
      }

      notifications.push({
        id: 99,
        type: "info",
        title: `${total} menções nas últimas 24h`,
        message: `${posAtual} positiva(s) • ${neuAtual} neutra(s) • ${negAtual} negativa(s).`,
        time: current24h[0] ? fmt(new Date(current24h[0].publishedAt)) : fmt(now),
      });
    }

    return notifications;
  }),
});
