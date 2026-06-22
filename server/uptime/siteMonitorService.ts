import type { getDb } from "../db";
import {
  alertSettings,
  siteMonitorChecks,
  siteMonitorSettings,
} from "../../drizzle/schema";
import { desc, eq, gte, lt } from "drizzle-orm";
import { checkSiteAvailability } from "../uptime/checkSite";
import { sendUptimeAlert } from "../email";

type Db = NonNullable<Awaited<ReturnType<typeof getDb>>>;

const ALERT_COOLDOWN_MS = 30 * 60 * 1000;
const CHECK_RETENTION_DAYS = 30;

function defaultMonitorUrl(): string {
  return process.env.SITE_MONITOR_URL ?? "http://localhost:3000/";
}

export async function getOrCreateMonitorSettings(db: Db) {
  const rows = await db.select().from(siteMonitorSettings).limit(1);
  if (rows[0]) return rows[0];

  await db.insert(siteMonitorSettings).values({
    monitorUrl: defaultMonitorUrl(),
    enabled: true,
    slowThresholdMs: 3000,
    alertOnDown: true,
    alertOnSlow: false,
  });

  const [created] = await db.select().from(siteMonitorSettings).limit(1);
  return created!;
}

async function maybeSendAlert(
  db: Db,
  settings: typeof siteMonitorSettings.$inferSelect,
  check: {
    status: "up" | "down" | "slow";
    responseTimeMs: number;
    statusCode: number | null;
    errorMessage: string | null;
  },
  dashboardUrl: string
) {
  const shouldAlert =
    (check.status === "down" && settings.alertOnDown) ||
    (check.status === "slow" && settings.alertOnSlow);

  if (!shouldAlert || check.status === "up") return;

  if (settings.lastAlertAt) {
    const elapsed = Date.now() - new Date(settings.lastAlertAt).getTime();
    if (elapsed < ALERT_COOLDOWN_MS) return;
  }

  const alertRows = await db.select().from(alertSettings).limit(1);
  const recipients = (alertRows[0]?.recipients ?? "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);

  if (recipients.length === 0) return;

  await sendUptimeAlert({
    to: recipients,
    status: check.status,
    url: settings.monitorUrl,
    responseTimeMs: check.responseTimeMs,
    statusCode: check.statusCode,
    errorMessage: check.errorMessage,
    dashboardUrl,
  });

  await db
    .update(siteMonitorSettings)
    .set({ lastAlertAt: new Date() })
    .where(eq(siteMonitorSettings.id, settings.id));
}

async function pruneOldChecks(db: Db) {
  const cutoff = new Date(Date.now() - CHECK_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  await db.delete(siteMonitorChecks).where(lt(siteMonitorChecks.checkedAt, cutoff));
}

/** Executa uma verificação de uptime e persiste o resultado. */
export async function runSiteMonitorCheck(
  db: Db,
  options?: { dashboardUrl?: string; force?: boolean }
) {
  const settings = await getOrCreateMonitorSettings(db);

  if (!settings.enabled && !options?.force) {
    return { skipped: true as const, reason: "disabled" };
  }

  const result = await checkSiteAvailability(
    settings.monitorUrl,
    settings.slowThresholdMs
  );

  await db.insert(siteMonitorChecks).values({
    url: settings.monitorUrl,
    status: result.status,
    responseTimeMs: result.responseTimeMs,
    statusCode: result.statusCode,
    errorMessage: result.errorMessage,
  });

  await db
    .update(siteMonitorSettings)
    .set({
      lastStatus: result.status,
      lastCheckedAt: new Date(),
    })
    .where(eq(siteMonitorSettings.id, settings.id));

  const dashboardUrl =
    options?.dashboardUrl ?? process.env.SITE_MONITOR_URL ?? settings.monitorUrl;

  await maybeSendAlert(db, settings, result, dashboardUrl);
  await pruneOldChecks(db);

  return {
    skipped: false as const,
    status: result.status,
    responseTimeMs: result.responseTimeMs,
    statusCode: result.statusCode,
    errorMessage: result.errorMessage,
    checkedAt: new Date(),
  };
}

/** Retorna dados agregados para o dashboard de monitoramento. */
export async function getSiteMonitorDashboard(db: Db, hours = 24) {
  const settings = await getOrCreateMonitorSettings(db);
  const since = new Date(Date.now() - hours * 60 * 60 * 1000);

  const checks = await db
    .select()
    .from(siteMonitorChecks)
    .where(gte(siteMonitorChecks.checkedAt, since))
    .orderBy(desc(siteMonitorChecks.checkedAt))
    .limit(500);

  const upCount = checks.filter((c) => c.status === "up").length;
  const downCount = checks.filter((c) => c.status === "down").length;
  const slowCount = checks.filter((c) => c.status === "slow").length;
  const total = checks.length;

  const uptimePercent =
    total === 0
      ? 100
      : Math.round(((upCount + slowCount) / total) * 1000) / 10;

  const avgResponseTime =
    total === 0
      ? 0
      : Math.round(
          checks.reduce((sum, c) => sum + c.responseTimeMs, 0) / total
        );

  const chartData = [...checks]
    .reverse()
    .slice(-48)
    .map((c) => ({
      time: new Date(c.checkedAt).toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "America/Cuiaba",
      }),
      responseTimeMs: c.responseTimeMs,
      status: c.status,
    }));

  return {
    settings: {
      monitorUrl: settings.monitorUrl,
      enabled: settings.enabled,
      slowThresholdMs: settings.slowThresholdMs,
      alertOnDown: settings.alertOnDown,
      alertOnSlow: settings.alertOnSlow,
    },
    current: {
      status: settings.lastStatus ?? (checks[0]?.status ?? "up"),
      lastCheckedAt: settings.lastCheckedAt ?? checks[0]?.checkedAt ?? null,
      responseTimeMs: checks[0]?.responseTimeMs ?? null,
      statusCode: checks[0]?.statusCode ?? null,
      errorMessage: checks[0]?.errorMessage ?? null,
    },
    stats: {
      uptimePercent,
      avgResponseTimeMs: avgResponseTime,
      totalChecks: total,
      upCount,
      downCount,
      slowCount,
      hours,
    },
    chartData,
    recentChecks: checks.slice(0, 10).map((c) => ({
      id: c.id,
      status: c.status,
      responseTimeMs: c.responseTimeMs,
      statusCode: c.statusCode,
      errorMessage: c.errorMessage,
      checkedAt: c.checkedAt,
    })),
  };
}
