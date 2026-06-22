/** Intervalo recomendado entre coletas automáticas de notícias (AGENT cron → /api/scheduled/collect-news). */
export const NEWS_COLLECT_INTERVAL_HOURS = 4;

/** Expressão cron UTC (6 campos: seg min hora dia mês dia-semana) — a cada 4 horas. */
export const NEWS_COLLECT_CRON_UTC = "0 0 */4 * * *";

export const NEWS_COLLECT_INTERVAL_LABEL = "a cada 4 horas";
