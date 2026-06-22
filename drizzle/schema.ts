import {
  boolean,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Portais de notícias cadastrados pelo usuário.
 */
export const portals = mysqlTable("portals", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  url: varchar("url", { length: 500 }).notNull(),
  active: boolean("active").default(true).notNull(),
  /** Se true, o portal é visível para todos os usuários como fonte pública */
  isPublic: boolean("isPublic").default(true).notNull(),
  /** openId do usuário que cadastrou o portal */
  createdBy: varchar("createdBy", { length: 64 }),
  /** Nome do usuário que cadastrou (para exibição) */
  authorName: varchar("authorName", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Portal = typeof portals.$inferSelect;
export type InsertPortal = typeof portals.$inferInsert;

/**
 * Notícias coletadas dos portais e analisadas pelo LLM.
 */
export const news = mysqlTable("news", {
  id: int("id").autoincrement().primaryKey(),
  portalId: int("portalId").notNull(),
  portalName: varchar("portalName", { length: 255 }).notNull(),
  title: text("title").notNull(),
  summary: text("summary"),
  url: varchar("url", { length: 1000 }),
  sentiment: mysqlEnum("sentiment", ["positiva", "neutra", "negativa"]).notNull(),
  sentimentScore: int("sentimentScore").default(0),
  sentimentReason: text("sentimentReason"),
  publishedAt: timestamp("publishedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type News = typeof news.$inferSelect;
export type InsertNews = typeof news.$inferInsert;

/**
 * Configurações de alertas por e-mail.
 * Armazena destinatários e regras de disparo de notificações.
 */
export const alertSettings = mysqlTable("alert_settings", {
  id: int("id").autoincrement().primaryKey(),
  /** E-mails destinatários separados por vírgula */
  recipients: text("recipients").notNull(),
  /** Dispara alerta quando menções negativas aumentam acima deste % */
  negativeThreshold: int("negativeThreshold").default(20).notNull(),
  /** Dispara alerta urgente quando score de sentimento for <= este valor */
  urgentScoreThreshold: int("urgentScoreThreshold").default(3).notNull(),
  /** Ativa/desativa alertas de pico negativo */
  alertOnNegativePeak: boolean("alertOnNegativePeak").default(true).notNull(),
  /** Ativa/desativa alertas urgentes (notícia muito negativa) */
  alertOnUrgent: boolean("alertOnUrgent").default(true).notNull(),
  /** Ativa/desativa relatório diário */
  dailyReportEnabled: boolean("dailyReportEnabled").default(true).notNull(),
  /** Hora de envio do relatório diário (0-23, UTC-4 Cuiabá) */
  dailyReportHour: int("dailyReportHour").default(8).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AlertSettings = typeof alertSettings.$inferSelect;
export type InsertAlertSettings = typeof alertSettings.$inferInsert;

/**
 * Notícias sobre Inteligência Artificial coletadas diariamente.
 * Fontes nacionais e de Mato Grosso, sumarizadas pelo LLM.
 */
export const aiNews = mysqlTable("ai_news", {
  id: int("id").autoincrement().primaryKey(),
  source: varchar("source", { length: 255 }).notNull(),
  sourceUrl: varchar("sourceUrl", { length: 500 }),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  url: varchar("url", { length: 1000 }),
  category: varchar("category", { length: 100 }).default("IA Geral"),
  relevance: mysqlEnum("relevance", ["alta", "media", "baixa"]).default("media"),
  publishedAt: timestamp("publishedAt").defaultNow().notNull(),
  collectedAt: timestamp("collectedAt").defaultNow().notNull(),
});

export type AiNews = typeof aiNews.$inferSelect;
export type InsertAiNews = typeof aiNews.$inferInsert;

/**
 * Configurações de monitoramento de disponibilidade do site.
 */
export const siteMonitorSettings = mysqlTable("site_monitor_settings", {
  id: int("id").autoincrement().primaryKey(),
  /** URL monitorada (ex: https://seu-dominio.com/) */
  monitorUrl: varchar("monitorUrl", { length: 500 }).notNull(),
  /** Ativa/desativa verificações automáticas */
  enabled: boolean("enabled").default(true).notNull(),
  /** Tempo de resposta acima deste valor (ms) é considerado lento */
  slowThresholdMs: int("slowThresholdMs").default(3000).notNull(),
  /** Envia e-mail quando o site ficar offline */
  alertOnDown: boolean("alertOnDown").default(true).notNull(),
  /** Envia e-mail quando o site estiver lento */
  alertOnSlow: boolean("alertOnSlow").default(false).notNull(),
  /** Último status conhecido */
  lastStatus: mysqlEnum("lastStatus", ["up", "down", "slow"]),
  /** Última verificação realizada */
  lastCheckedAt: timestamp("lastCheckedAt"),
  /** Evita spam de alertas — último e-mail enviado */
  lastAlertAt: timestamp("lastAlertAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SiteMonitorSettings = typeof siteMonitorSettings.$inferSelect;
export type InsertSiteMonitorSettings = typeof siteMonitorSettings.$inferInsert;

/**
 * Histórico de verificações de disponibilidade e desempenho.
 */
export const siteMonitorChecks = mysqlTable("site_monitor_checks", {
  id: int("id").autoincrement().primaryKey(),
  url: varchar("url", { length: 500 }).notNull(),
  status: mysqlEnum("status", ["up", "down", "slow"]).notNull(),
  responseTimeMs: int("responseTimeMs").notNull(),
  statusCode: int("statusCode"),
  errorMessage: text("errorMessage"),
  checkedAt: timestamp("checkedAt").defaultNow().notNull(),
});

export type SiteMonitorCheck = typeof siteMonitorChecks.$inferSelect;
export type InsertSiteMonitorCheck = typeof siteMonitorChecks.$inferInsert;
