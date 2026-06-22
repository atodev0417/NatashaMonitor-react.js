/**
 * Handler: POST /api/scheduled/daily-report
 * Heartbeat cron que envia o relatório diário de menções por e-mail.
 * Dispara todos os dias às 8h (horário de Cuiabá = 12h UTC).
 */

import type { Request, Response } from "express";
import { sdk } from "../_core/sdk";
import { getDb } from "../db";
import { alertSettings, news } from "../../drizzle/schema";
import { gte, sql } from "drizzle-orm";
import { sendDailyReport } from "../email";
import { dedupeNewsRows } from "../newsDedup";

export async function dailyReportHandler(req: Request, res: Response) {
  try {
    // 1. Autenticar — só aceita chamadas do cron
    const user = await sdk.authenticateRequest(req);
    if (!user.isCron) {
      return res.status(403).json({ error: "cron-only" });
    }

    const db = await getDb();
    if (!db) return res.status(500).json({ error: "Banco de dados indisponível" });

    // 2. Buscar configurações de alerta
    const settingsRows = await db.select().from(alertSettings).limit(1);
    if (settingsRows.length === 0) {
      return res.json({ ok: true, skipped: "no-settings" });
    }
    const settings = settingsRows[0];

    // 3. Verificar se relatório diário está habilitado e há destinatários
    if (!settings.dailyReportEnabled) {
      return res.json({ ok: true, skipped: "disabled" });
    }
    const recipients = settings.recipients
      .split(",")
      .map((e) => e.trim())
      .filter((e) => e.length > 0);
    if (recipients.length === 0) {
      return res.json({ ok: true, skipped: "no-recipients" });
    }

    // 4. Calcular métricas das últimas 24h
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentNews = dedupeNewsRows(
      await db
        .select()
        .from(news)
        .where(gte(news.publishedAt, since))
    );

    const positivas = recentNews.filter((n) => n.sentiment === "positiva").length;
    const neutras   = recentNews.filter((n) => n.sentiment === "neutra").length;
    const negativas = recentNews.filter((n) => n.sentiment === "negativa").length;
    const total     = recentNews.length;

    // 5. Calcular variação em relação às 24h anteriores
    const prev24Start = new Date(Date.now() - 48 * 60 * 60 * 1000);
    const prevNews = dedupeNewsRows(
      await db
        .select()
        .from(news)
        .where(
          sql`${news.publishedAt} >= ${prev24Start} AND ${news.publishedAt} < ${since}`
        )
    );
    const prevPositivas = prevNews.filter((n) => n.sentiment === "positiva").length;
    const prevNegativas = prevNews.filter((n) => n.sentiment === "negativa").length;
    const posChange = prevPositivas > 0
      ? Math.round(((positivas - prevPositivas) / prevPositivas) * 100)
      : 0;
    const negChange = prevNegativas > 0
      ? Math.round(((negativas - prevNegativas) / prevNegativas) * 100)
      : 0;

    // 6. Top 3 notícias recentes
    const topNews = recentNews
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
      .slice(0, 3)
      .map((n) => ({
        title: n.title,
        source: n.portalName,
        sentiment: n.sentiment as "positiva" | "neutra" | "negativa",
      }));

    // 7. Enviar relatório
    const date = new Date().toLocaleDateString("pt-BR", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const result = await sendDailyReport({
      to: recipients,
      date,
      positivas,
      neutras,
      negativas,
      total,
      posChange,
      negChange,
      topNews,
      dashboardUrl: `${process.env.VITE_FRONTEND_FORGE_API_URL ?? "https://natashamon-nkhvncjz.manus.space"}`,
    });

    if (result.error) {
      console.error("[daily-report] Erro ao enviar e-mail:", result.error);
      return res.status(500).json({ error: result.error.message });
    }

    console.log(`[daily-report] Relatório enviado para ${recipients.length} destinatário(s). Total notícias 24h: ${total}`);
    return res.json({ ok: true, sent: recipients.length, total });

  } catch (err) {
    console.error("[daily-report] Handler error:", err);
    return res.status(500).json({
      error: String(err),
      timestamp: new Date().toISOString(),
    });
  }
}
